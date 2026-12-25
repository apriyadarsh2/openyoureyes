const n0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const n1 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const n2 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const num = (v: number) => n0.format(v);
export const num1 = (v: number) => n1.format(v);
/** Rupees to a readable lakh or crore figure. */
export function inr(v: number | null | undefined): string {
  if (v === null || v === undefined) return "Not available";
  if (Math.abs(v) >= 1e7) return `₹${n2.format(v / 1e7)} crore`;
  if (Math.abs(v) >= 1e5) return `₹${n2.format(v / 1e5)} lakh`;
  return `₹${n0.format(v)}`;
}
/** Crore figure, switching to lakh crore when large. */
export function cr(v: number): string {
  if (v >= 1e5) return `₹${n2.format(v / 1e5)} lakh crore`;
  return `₹${v >= 100 ? n0.format(v) : n2.format(v)} crore`;
}
export const pct = (v: number, d = 0) => `${v.toFixed(d)}%`;
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
