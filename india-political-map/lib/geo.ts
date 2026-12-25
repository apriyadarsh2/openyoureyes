/** Is the point inside these rings (flat lists of lon, lat)? */
export function inside(rings: number[][], x: number, y: number) {
  let i = false;
  for (const r of rings) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if (r[a + 1] > y !== r[b + 1] > y && x < ((r[b] - r[a]) * (y - r[a + 1])) / (r[b + 1] - r[a + 1]) + r[a]) i = !i;
  return i;
}
