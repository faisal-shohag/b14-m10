import { randomBytes } from 'node:crypto';

export const newTranId = () => `RB-${Date.now()}-${randomBytes(6).toString('hex')}`;

// No 0/O/1/I: PNRs get read aloud and typed by hand.
const PNR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newPnr = () => [...randomBytes(6)].map((b) => PNR_ALPHABET[b % PNR_ALPHABET.length]).join('');

/** Gateway amounts are strings like "500.00"; compare numerically with a sub-paisa tolerance. */
export const amountsMatch = (expected: number, gateway: string | number) =>
  Math.abs(expected - Number(gateway)) < 0.01;
