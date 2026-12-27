import type { ReactNode } from "react";
import { Crumbs } from "@/components/Ld";
import { Head } from "@/components/ui";
import { POLICY_DATE } from "@/lib/site";
type Part = [string, string, ReactNode];
/** One section: its address on the page, its heading and its words. */
export const sec = (id: string, title: string, body: ReactNode): Part => [id, title, body];
/** One plain layout for every policy page. */
export default function Doc({ t, h, lead, parts, date = true }: { t: string; h: string; lead: ReactNode; parts: Part[]; date?: boolean }) {
  return (
    <>
      <Crumbs t={[[t, h]]} />
      <Head t={t}><p className="lead">{lead}</p>{date && <p className="src">Last changed on {POLICY_DATE}. <a href="/changelog/">See what changed</a>.</p>}</Head>
      <div className="w doc">
        {parts.map(([id, title, body]) => <section key={id} id={id}><h2>{title}</h2><div>{body}</div></section>)}
      </div>
    </>
  );
}
