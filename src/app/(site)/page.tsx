import { Home } from "@/components/home/home";
import { site } from "@/lib/site";
import "@/styles/readers.css";
import "@/styles/home.css";
import "@/styles/essay.css";
import "@/styles/ledger.css";

const app = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: site.name,
  url: `${site.url}/`,
  description: site.description,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app).replace(/</g, "\\u003c") }} />
      <Home />
    </>
  );
}
