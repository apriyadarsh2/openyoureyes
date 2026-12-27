import published from "@/data/eci-2024.json";
// These IDs join older election results and map shapes. Keep them and their URLs stable.
// Use the ECI Gazette, 6 June 2024, only when presenting the latest general election.
export const gazette = "https://elections24.eci.gov.in/docs/50qq4HbUXP.pdf";
export const revised: Record<string, { name: string; no: number; reserved: string; previous: string }> = published;
export function seatLabel(id: string | number, fallback: string, year = 2024) {
  const change = revised[id];
  return change ? (year >= 2024 ? change.name : change.previous) : fallback;
}
