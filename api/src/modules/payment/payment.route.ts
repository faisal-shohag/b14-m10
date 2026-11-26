import { Router, type Request, type Response } from 'express';
import { env } from '../../config/env.js';
import { callbackLimiter } from '../../middlewares/rateLimit.js';
import { paymentService } from './payment.service.js';

export const paymentRouter = Router();

// Gateway callbacks (public; SSLCommerz POSTs form data). Never trusted: settle() re-validates server to server.
const toWeb = (res: Response, outcome: 'success' | 'fail' | 'cancel', tranId: unknown) =>
  res.redirect(303, `${env.WEB_URL}/payment/${outcome}?tran_id=${encodeURIComponent(typeof tranId === 'string' ? tranId : '')}`);

paymentRouter.post('/success', callbackLimiter, async (req: Request, res: Response) => {
  await paymentService.settle(req.body ?? {}).catch((e) => console.error('settle failed', e));
  toWeb(res, 'success', req.body?.tran_id);
});

paymentRouter.post('/fail', callbackLimiter, async (req: Request, res: Response) => {
  await paymentService.markUnpaid(req.body?.tran_id, 'failed');
  toWeb(res, 'fail', req.body?.tran_id);
});

paymentRouter.post('/cancel', callbackLimiter, async (req: Request, res: Response) => {
  await paymentService.markUnpaid(req.body?.tran_id, 'cancelled');
  toWeb(res, 'cancel', req.body?.tran_id);
});
