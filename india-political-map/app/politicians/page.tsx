import type { Metadata } from "next";
import PeopleTable from "@/components/PeopleTable";
import { Head, Src } from "@/components/ui";
import { conById, people } from "@/lib/data";
import { num } from "@/lib/fmt";
export const metadata: Metadata = { title: "Members of the Lok Sabha since 2009", description: "Everyone elected to the Lok Sabha in 2009, 2014, 2019 or 2024, with the cases and assets each one declared under oath." };
const also = Object.fromEntries(people.flatMap((p) => { const t = p.e.filter((e) => e.y === p.e[0].y).slice(1); return t.length ? [[p.id, t.map((e) => conById.get(e.pc)!.n).join(" and ")]] : []; }));
export default function Page() {
  return (
    <>
      <Head t="Members of Parliament"><p className="lead">{num(people.length)} people elected to the Lok Sabha in 2009, 2014, 2019 or 2024, with what each one declared under oath.</p></Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <PeopleTable also={also} />
        <Src>ADR reports on Lok Sabha winners 2009 to 2024 and the candidate affidavit dataset for 2004 to 2019. A declared case is not a conviction. The same person can appear twice if their name was written very differently in two elections.</Src>
      </div>
    </>
  );
}
