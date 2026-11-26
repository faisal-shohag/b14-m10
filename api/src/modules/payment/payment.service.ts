import { logEvent } from '../../shared/logger.js';
import { Booking } from '../booking/booking.model.js';
import { releaseSeats } from '../booking/booking.service.js';
import { amountsMatch, newPnr } from './payment.utils.js';
import { sslcommerz } from './sslcommerz.service.js';

const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;

export const paymentService = {
  /**
   * Success redirect. Never trusts the posted body: confirms with the Validation API,
   * then checks tran_id and amount. pending -> paid is a single conditional update, so a refreshed
   * success page (or a duplicate post) can never process the same booking twice.
   */
  async settle(body: Record<string, unknown>) {
    const tranId = typeof body.tran_id === 'string' ? body.tran_id : '';
    const valId = typeof body.val_id === 'string' ? body.val_id : '';
    if (!tranId || !valId) return;

    const booking = await Booking.findOne({ tranId });
    if (!booking || booking.status !== 'pending') return;

    const v = await sslcommerz.validate(valId);
    if (!v || (v.status !== 'VALID' && v.status !== 'VALIDATED')) return;
    if (v.tran_id !== tranId || v.currency !== 'BDT' || !amountsMatch(booking.total, v.amount)) {
      logEvent('error', 'payment.mismatch', { tranId, expected: booking.total, got: { tran_id: v.tran_id, amount: v.amount, currency: v.currency } });
      const r = await Booking.updateOne({ _id: booking._id, status: 'pending' }, { $set: { status: 'failed', gatewayResponse: v, updatedAt: new Date() } });
      if (r.modifiedCount) await releaseSeats(booking);
      return;
    }

    // PNR is unique; on the (rare) collision try a fresh one.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const r = await Booking.updateOne(
          { _id: booking._id, status: 'pending' },
          { $set: { status: 'paid', pnr: newPnr(), valId, paidAt: new Date(), gatewayResponse: v, updatedAt: new Date() } },
        );
        if (r.modifiedCount) logEvent('info', 'booking.paid', { tranId, total: booking.total });
        return;
      } catch (e) {
        if (!isDuplicate(e)) throw e;
      }
    }
    logEvent('error', 'booking.pnr_exhausted', { tranId });
  },

  /** Fail/cancel redirect: only a pending booking moves, and only then are its seats returned. */
  async markUnpaid(tranId: unknown, status: 'failed' | 'cancelled') {
    if (typeof tranId !== 'string') return;
    const b = await Booking.findOneAndUpdate({ tranId, status: 'pending' }, { $set: { status, updatedAt: new Date() } });
    if (b) await releaseSeats(b);
  },
};
