import { LegalPage } from '@/components/legal-page';

export const metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="[date]">
      <p>By creating an account or booking a ticket on RailBondhu you agree to these terms.</p>

      <h2>Bookings</h2>
      <ul>
        <li>A booking is confirmed only after payment succeeds and a PNR is shown. Up to 4 seats in one class per booking.</li>
        <li>Seats are held while you pay. If payment fails or is cancelled, the seats are released.</li>
        <li>Passenger names must match a valid photo ID carried on the journey. Seat numbers are assigned by the operator on board.</li>
        <li>Tickets are valid only for the train, class and date shown.</li>
      </ul>

      <h2>Operators</h2>
      <ul>
        <li>Operators are responsible for the accuracy of their train schedules, fares and capacity.</li>
        <li>New and edited trains are reviewed before they are shown to passengers.</li>
        <li>An operator may cancel a trip only before any seat on it has been paid for.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>Do not abuse the platform, attempt to bypass payments, hold seats you do not intend to buy, or resell tickets.</p>

      <h2>Liability</h2>
      <p>[Company name] is a booking platform and does not operate trains. Delays and service changes are the responsibility of the operator. [Add governing law and contact details.]</p>
    </LegalPage>
  );
}
