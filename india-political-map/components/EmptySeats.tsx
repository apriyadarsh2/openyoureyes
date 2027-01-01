import updates from "@/data/ward-updates.json";
const mp = updates["madhya-pradesh"], list = (a: string[]) => a.join(", ").replace(/, (\d+)$/, " and $1");
/** Madhya Pradesh: the wards of a town that had no councillor when the by-election was put off, and the year of a by-election. Key: district|town. */
const emptySeats = (slug: string, district: string, town: string) => (slug === "madhya-pradesh" ? (mp.empty as Record<string, string[]>)[`${district}|${town}`] ?? [] : []);
/** How many wards of this town show no name. Indore's ward 44 is a case of its own. */
export const nameless = (slug: string, district: string, town: string) => emptySeats(slug, district, town).length + (slug === "madhya-pradesh" && town === "इन्दौर" ? 1 : 0);
export default function EmptySeats({ slug, district, town, ward }: { slug: string; district: string; town: string; ward?: string }) {
  if (slug !== "madhya-pradesh") return null;
  const key = `${district}|${town}`, none = emptySeats(slug, district, town), by = (mp.by as Record<string, Record<string, number>>)[key]?.[ward ?? ""];
  return <>
    {!!by && <p className="small soft">This councillor won a by-election. The gazette is from {by}.</p>}
    {none.length > 0 && <p className="note">{none.length > 1 ? `Wards ${list(none)} had` : `Ward ${none[0]} had`} no councillor on {mp.on}. The <a href={mp.u}>state commission called a by-election</a> and then <a href={mp.off}>put it off</a>. A later change may be missing.</p>}
    {key === "इन्दौर|इन्दौर" && <p className="small soft">The <a href="https://imcindore.mp.gov.in/councillors">corporation’s own list</a> gives no name for ward 44 and says that a court decision is pending.</p>}
  </>;
}
