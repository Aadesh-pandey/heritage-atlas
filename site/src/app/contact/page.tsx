import InfoPage from "@/components/InfoPage";

export const metadata = { title: "Contact | Heritage Atlas" };

export default function Contact() {
  return (
    <InfoPage title="Contact">
      <p>
        Write to us at{" "}
        <a className="underline" href="mailto:heritageatlas800@gmail.com">heritageatlas800@gmail.com</a>.
      </p>
      <p>You can contact us about:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Corrections:</strong> please include the page link and, if you can, a source for the right information.</li>
        <li><strong>Privacy requests:</strong> to correct your details, delete your account or withdraw consent. Please write from the email address you used to sign up.</li>
        <li><strong>Suggestions or questions</strong> about the website.</li>
      </ul>
      <p>This is a small independent project, so replies may take some time.</p>
    </InfoPage>
  );
}
