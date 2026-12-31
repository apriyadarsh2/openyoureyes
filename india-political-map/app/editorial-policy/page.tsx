import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { APPROVAL_FROM, CONVICTIONS_FROM } from "@/lib/site";
export const metadata: Metadata = { title: "Editorial policy", description: "How OpenYourEyes decides what to publish, how it treats acquittals, and how it stays fair to every party." };
export default function Page() {
  return <Doc t="Editorial policy" h="/editorial-policy/" lead="These are the rules we hold ourselves to. If you see us break one, tell us." parts={[
    sec("fair", "The same rules for every party", <p>Every party and every person is treated in the same way. We back no party and rate no person. We do not rank parties by criminal cases, because a party that wins more seats would always come out on top. See <a href="/funding/">who pays for this and our party ties</a>.</p>),
    sec("who", "Who is included", <p>Everyone who won a Lok Sabha seat in 2009, 2014, 2019 or 2024; candidates in those elections where our sources list them; sitting MLAs, Rajya Sabha members and state council members; and, once they file, candidates for the next assembly elections. We do not pick people. If a source leaves someone out, <a href="/sources/">we say so</a>.</p>),
    sec("words", "Words", <><p>Report cards, tables and comparisons use neutral words. We say “declared cases”, never “criminal”. We name the year a figure was sworn.</p><p>The home page speaks more plainly, because it asks people to look before they vote. It must still be true, and it must show its source.</p></>),
    sec("court", "Court results", <><p>An acquittal, or a case that was cancelled or withdrawn, is shown beside the count as soon as a court record or two separate newsrooms confirm it. We do not change the number, because it is what the person swore.</p><p>A new conviction, or a change to a conviction, is shown only after two separate newsrooms report it and a person, or Claude, an outside AI model, has checked it.</p></>),
    sec("person", "What a person must approve", <p>Since {APPROVAL_FROM}, a person approves every new case count above zero before it goes live. Until {CONVICTIONS_FROM} this was also so for every new or changed conviction. Older counts passed our automatic checks but were not all read by a person one by one.</p>),
    sec("old", "Past and present", <p>We keep past affidavits because voters have a fair interest in them. Each one shows its year, so it is not taken for the position today.</p>),
    sec("promises", "Promises", <p>For a Union government we count every specific promise in its manifesto, and use the same labels for each party. We give a percentage only when we could read the whole manifesto. Where others have counted too, we show their result beside ours. <a href="/promises/#rules">How we count</a>.</p>),
    sec("ai", "AI", <p>An AI model helps to read scanned papers and news reports. It may confirm a court result, including a conviction, when two separate newsrooms report it. It may not approve a case count above zero. <a href="/ai-policy/">Where we use AI</a>.</p>),
    sec("reply", "Right of reply", <p>Anyone named here can send a short, factual reply about their own record through the <a href="/corrections/">private form</a>. If we can confirm it, we will show it or correct the record.</p>),
    sec("fix", "Mistakes", <p>We correct mistakes in the open and list them on the <a href="/corrections/#log">corrections page</a>. If you do not agree with a decision, <a href="/grievance/#again">ask us to look again</a>.</p>),
  ]} />;
}
