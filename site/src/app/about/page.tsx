import InfoPage from "@/components/InfoPage";

export const metadata = { title: "About | Heritage Atlas" };

const h2 = "pt-3 font-serif text-xl";

export default function About() {
  return (
    <InfoPage title="About Heritage Atlas">
      <p className="italic">Discover Your Roots. Explore Your History.</p>
      <p>
        Heritage Atlas is a platform for exploring the history, culture and heritage of countries, states and districts. Choose a place and you will find its history, monuments, tourism, personalities, culture and a timeline, together with a map.
      </p>

      <h2 className={h2}>How the information is collected</h2>
      <p>
        Content is compiled from public sources such as official government websites, the Census of India, UNESCO, the Archaeological Survey of India and reputable publications. Each item lists its sources, and where we rely on a secondary source such as Wikipedia, it is labelled as one.
      </p>

      <h2 className={h2}>How to read the labels</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Verified fact:</strong> supported by the sources listed.</li>
        <li><strong>Interpretation:</strong> a historian&apos;s view, or a claim where sources differ.</li>
        <li><strong>Local tradition or legend:</strong> a belief or story, not proven history.</li>
      </ul>
      <p>When something cannot be confirmed, we show &quot;Information currently unavailable&quot; instead of guessing.</p>

      <h2 className={h2}>Coverage</h2>
      <p>
        Heritage Atlas is still growing. Many places currently have only basic details, and some have none yet. The countries and states of the world are listed so that more places can be added over time.
      </p>

      <h2 className={h2}>Please note</h2>
      <p>
        This is an independent educational project and is not an official government website. The information is meant for general knowledge, not for legal, travel-safety or other important decisions. Please check official sources before you rely on it.
      </p>

      <h2 className={h2}>Found a mistake?</h2>
      <p>
        Use &quot;Report a correction&quot; at the bottom of any district page, or write to{" "}
        <a className="underline" href="mailto:heritageatlas800@gmail.com">heritageatlas800@gmail.com</a>.
      </p>

      <h2 className={h2}>Credits</h2>
      <p>
        Developed by Er. Aadesh Pandey. Maps use OpenStreetMap data (&copy; OpenStreetMap contributors). The lists of states and provinces come from the ISO 3166-2 standard. The website is built with Next.js, Supabase and Leaflet.
      </p>
    </InfoPage>
  );
}
