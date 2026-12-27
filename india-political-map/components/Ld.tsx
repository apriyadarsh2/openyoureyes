import { EMAIL, NAME, SITE } from "@/lib/site";
/** Facts for search engines. Never put cases, convictions or money here: a search result can show them without the words around them. */
export const Ld = ({ d }: { d: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...d }).replace(/</g, "\\u003c") }} />;
export const Crumbs = ({ t }: { t: [string, string][] }) => <Ld d={{ "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ...t].map(([name, h], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + h })) }} />;
export const PersonLd = ({ id, n, d }: { id: string; n: string; d: string }) => <Ld d={{ "@type": "Person", name: n, url: `${SITE}/politicians/${id}/`, description: d }} />;
export const SiteLd = () => <Ld d={{ "@graph": [
  { "@type": "Organization", "@id": `${SITE}/#org`, name: NAME, url: `${SITE}/`, email: EMAIL, publishingPrinciples: `${SITE}/editorial-policy/`, correctionsPolicy: `${SITE}/corrections/` },
  { "@type": "WebSite", "@id": `${SITE}/#site`, name: NAME, url: `${SITE}/`, inLanguage: "en-IN", publisher: { "@id": `${SITE}/#org` }, potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE}/search/?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
] }} />;
export const FilmLd = () => <Ld d={{ "@type": "VideoObject", name: "Open Your Eyes", description: "A five minute animated film about India’s elections and promises since 1947.", thumbnailUrl: `${SITE}/film/poster.jpg`, contentUrl: `${SITE}/film/open-your-eyes.mp4`, uploadDate: "2026-12-25T12:30:58Z", duration: "PT5M" }} />;
