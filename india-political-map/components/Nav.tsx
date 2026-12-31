"use client";
import { usePathname } from "next/navigation";
const L = [["/record/", "India’s record"], ["/promises/", "Promises"], ["/here/", "My area"], ["/next/", "2027 elections"], ["/money/", "Money"], ["/accused/", "Declared cases"], ["/compare/", "Compare"], ["/mlas/", "MLAs"], ["/politicians/", "MPs"], ["/constituencies/", "Constituencies"], ["/search/", "Search"]];
export default function Nav() {
  const p = usePathname(), home = p === "/";
  const items = L.map(([h, t]) => <li key={h}><a href={h} aria-current={p.startsWith(h) ? "page" : undefined}>{t}</a></li>);
  return (
    <nav className={`nav${home ? " over" : ""}`} aria-label="Main">
      <a className="brand" href="/">
        <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden><path d="M1 10C8-1.5 26-1.5 33 10 26 21.5 8 21.5 1 10Z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17" cy="10" r="6" fill="currentColor" /></svg>
        OpenYourEyes
      </a>
      <ul>{items}</ul>
      <details key={p}><summary>Menu</summary><ul>{items}</ul></details>
    </nav>
  );
}
