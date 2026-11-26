import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors.js';

const base = () => (env.SSLCOMMERZ_IS_LIVE ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com');

function creds() {
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
    throw new AppError(503, 'Payments are not configured', 'PAYMENTS_UNAVAILABLE');
  }
  return { store_id: env.SSLCOMMERZ_STORE_ID, store_passwd: env.SSLCOMMERZ_STORE_PASSWORD };
}

export interface InitInput {
  tranId: string;
  amount: number;
  productName: string;
  customer: { name: string; email: string; phone?: string };
}

export interface ValidationResult {
  status: string;
  tran_id: string;
  amount: string;
  currency: string;
  [k: string]: unknown;
}

export const sslcommerz = {
  /** Creates a gateway session and returns the hosted payment page URL. */
  async initSession(i: InitInput): Promise<string> {
    const body = new URLSearchParams({
      ...creds(),
      total_amount: i.amount.toFixed(2),
      currency: 'BDT',
      tran_id: i.tranId,
      success_url: `${env.API_URL}/api/v1/payments/success`,
      fail_url: `${env.API_URL}/api/v1/payments/fail`,
      cancel_url: `${env.API_URL}/api/v1/payments/cancel`,
      cus_name: i.customer.name,
      cus_email: i.customer.email,
      // Required by the gateway but not collected by the app.
      cus_add1: 'Dhaka',
      cus_city: 'Dhaka',
      cus_country: 'Bangladesh',
      cus_phone: i.customer.phone || '01700000000',
      shipping_method: 'NO',
      product_name: i.productName.slice(0, 100),
      product_category: 'Travel',
      product_profile: 'non-physical-goods',
    });
    const res = await fetch(`${base()}/gwprocess/v4/api.php`, { method: 'POST', body });
    const json = (await res.json().catch(() => null)) as { status?: string; GatewayPageURL?: string; failedreason?: string } | null;
    if (!json || json.status !== 'SUCCESS' || !json.GatewayPageURL) {
      console.error('SSLCommerz init failed:', json?.failedreason ?? res.status);
      throw new AppError(502, 'Payment gateway error, try again', 'GATEWAY_ERROR');
    }
    return json.GatewayPageURL;
  },

  /** Server-to-server check. The only source of truth for "paid". */
  async validate(valId: string): Promise<ValidationResult | null> {
    const q = new URLSearchParams({ val_id: valId, ...creds(), format: 'json' });
    const res = await fetch(`${base()}/validator/api/validationserverAPI.php?${q}`);
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as ValidationResult | null;
  },
};
