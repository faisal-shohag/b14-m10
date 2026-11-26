import { LegalPage } from '@/components/legal-page';

export const metadata = { title: 'Refund Policy' };

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Refund Policy" updated="[date]">
      <p>This version of RailBondhu does not process refunds online.</p>
      <ul>
        <li>If a payment fails or you cancel it on the payment page, no money is taken and your held seats are released.</li>
        <li>If money was deducted but no PNR was issued, contact [support email] with your transaction id within [7] days. We will verify it with SSLCommerz and refund the full amount.</li>
        <li>If the operator cancels a trip after you paid, you receive a full refund within [7–10] working days.</li>
        <li>Cancellation of a confirmed ticket by the passenger is [not refundable / refundable minus a fee of X%]. [Decide and update.]</li>
      </ul>
    </LegalPage>
  );
}
