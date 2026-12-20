import InfoPage from "@/components/InfoPage";

export const metadata = { title: "Privacy Policy | Heritage Atlas" };

const h2 = "pt-3 font-serif text-xl";

export default function Privacy() {
  return (
    <InfoPage title="Privacy Policy" updated="20 December 2026">
      <p>
        Heritage Atlas (&quot;we&quot;, &quot;us&quot;) is an independent history and heritage website developed by Er. Aadesh Pandey.
        This page explains what personal data the website collects, why, and what you can do about it. You can write to us at{" "}
        <a className="underline" href="mailto:heritageatlas800@gmail.com">heritageatlas800@gmail.com</a>.
      </p>

      <h2 className={h2}>1. What we collect</h2>
      <p>You can use most of Heritage Atlas without an account. The details below apply if you choose to log in or send us a message.</p>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Account details:</strong> your email address, a password (kept only as a secure hash by our sign-in provider, so we cannot read it) and a display name. If you choose Google sign-in, Google shares your name and email address with us.</li>
        <li><strong>Your activity while logged in:</strong> the districts you save as favourites, the events you bookmark and the districts you recently viewed.</li>
        <li><strong>Corrections you send:</strong> your message, the page it refers to and your account.</li>
        <li><strong>Technical data:</strong> our hosting and database providers automatically process data such as your IP address, browser type and the time of each request, to deliver the site and keep it secure.</li>
      </ul>
      <p>We do not ask for your phone number, home address, payment details or precise location.</p>

      <h2 className={h2}>2. Why we use it</h2>
      <p>
        To create and protect your account, to show your saved items and dashboard, to review the corrections you send, and to run and secure the website.
        We do not sell your data and we do not show advertisements.
      </p>

      <h2 className={h2}>3. Cookies and browser storage</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Sign-in cookies, which keep you logged in. The site cannot work for logged-in users without them.</li>
        <li>A language cookie, which remembers whether you chose English or Hindi.</li>
        <li>A setting stored in your browser that remembers your light or dark mode choice.</li>
      </ul>
      <p>At the moment we do not use advertising or analytics cookies.</p>

      <h2 className={h2}>4. Who else handles your data</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Supabase</strong> provides our sign-in and database. Its servers may be located outside India.</li>
        <li><strong>Vercel</strong> hosts the website.</li>
        <li><strong>Google</strong>, only if you choose Google sign-in.</li>
        <li><strong>OpenStreetMap</strong> supplies the map images. Your browser loads them directly from OpenStreetMap servers, which can see your IP address and browser details.</li>
      </ul>
      <p>We do not share your data with anyone else, except when the law requires it.</p>

      <h2 className={h2}>5. How long we keep it</h2>
      <p>
        We keep your data while your account exists. If you delete your account, we delete your account, favourites, bookmarks, recently viewed list and the corrections you sent.
        Backups kept by our providers can take some time to expire.
      </p>

      <h2 className={h2}>6. Your choices</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>You can see your saved items in &quot;My space&quot; after logging in.</li>
        <li>You can delete your account yourself with the &quot;Delete my account&quot; button at the bottom of &quot;My space&quot;, or by emailing us.</li>
        <li>You can ask us to correct your details, or withdraw your consent, by emailing us. We aim to reply within 30 days.</li>
      </ul>

      <h2 className={h2}>7. Children</h2>
      <p>
        Heritage Atlas is meant for people aged 18 and over. If you are younger, please use it only with the permission of a parent or guardian.
      </p>

      <h2 className={h2}>8. Security</h2>
      <p>
        Data is sent over secure HTTPS connections and passwords are stored only as hashes. No website can promise perfect security, so please tell us if you notice a problem.
      </p>

      <h2 className={h2}>9. Changes</h2>
      <p>We may update this policy. The date at the top shows when it last changed.</p>

      <h2 className={h2}>10. Contact</h2>
      <p>
        Questions or requests about your data:{" "}
        <a className="underline" href="mailto:heritageatlas800@gmail.com">heritageatlas800@gmail.com</a>
      </p>
    </InfoPage>
  );
}
