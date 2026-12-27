import twiceJson from "@/data/twice.json";
import type { Other } from "@/lib/twice";
/** Winners only. Kept apart from lib/twice.ts because that file also goes to the browser. */
export const otherSeat = (y: number, pc: number): Other | undefined => (twiceJson.won as unknown as Record<string, Other>)[`${y}|${pc}`];
