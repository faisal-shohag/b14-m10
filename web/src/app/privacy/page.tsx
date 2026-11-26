import { LegalPage } from '@/components/legal-page';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="[date]">
      <p>[Company name] (&quot;RailBondhu&quot;, &quot;we&quot;) runs the RailBondhu website. This page explains what we collect, why, and your choices.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Account data: name, email, optional mobile number and a hashed password.</li>
        <li>Booking data: the trips you book, passenger names and ages, class, seats, amount and PNR.</li>
        <li>Payment data: transaction id and the status returned by SSLCommerz. We never see or store card or mobile-wallet credentials.</li>
        <li>Technical data: IP address and request logs, kept for security and debugging.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To issue and show your tickets, and to let the train operator see the passenger list for their trip.</li>
        <li>To process payments through SSLCommerz and prevent fraud.</li>
        <li>To keep the service secure and working.</li>
      </ul>

      <h2>Who we share it with</h2>
      <ul>
        <li>The operator of the train you booked (passenger names, ages, class and PNR).</li>
        <li>SSLCommerz, to process your payment (name, email, phone, amount).</li>
        <li>Our hosting and database providers, under contract.</li>
      </ul>

      <h2>Your choices</h2>
      <p>You can update your name and phone in your profile. To delete your account, contact us at [support email]. We keep booking records as long as the law requires.</p>
    </LegalPage>
  );
}
