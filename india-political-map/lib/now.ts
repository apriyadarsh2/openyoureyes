import { readFileSync } from "node:fs";
import type { Current } from "@/lib/seat";
/** For pages made at build time. The browser reads the same file as /data/current.json. */
export const current = JSON.parse(readFileSync("public/data/current.json", "utf8")) as Current;
export const seatNow = (pc: number) => current.ls[pc];
export const emptySeats = Object.values(current.ac).filter((x) => x.k === "vacant").length;
