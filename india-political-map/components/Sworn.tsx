/** Lok Sabha winners at every election since 1951: declared a case, declared none, or not known. Nobody was asked before 2004.
 *  [year, declared a case, winners checked, winners for whom we cannot tell]. For 2004 ADR printed only how many declared a case, so the other 418 may include papers that nobody checked. */
const Y: [number, number | null, number, number?][] = [[1951, null, 0], [1957, null, 0], [1962, null, 0], [1967, null, 0], [1971, null, 0], [1977, null, 0], [1980, null, 0], [1984, null, 0], [1989, null, 0], [1991, null, 0], [1996, null, 0], [1998, null, 0], [1999, null, 0], [2004, 125, 125, 418], [2009, 162, 543], [2014, 185, 542, 1], [2019, 233, 539, 4], [2024, 251, 543]];
export default function Sworn() {
  return (<>
    <p className="key"><span style={{ "--c": "var(--red)" } as React.CSSProperties}>Declared a criminal case</span><span style={{ "--c": "var(--ink)" } as React.CSSProperties}>Declared none</span><span className="hollow">Never asked, or not known</span></p>
    <ol className="sworn">{Y.map(([y, d, n, u = 0]) => <li key={y} className={d === null ? "na" : ""}><span className="col" role="img" aria-label={d === null ? `${y}: candidates did not have to declare cases` : `${y}: ${d} winners declared a case, ${n - d ? `${n - d} declared none` : "no count of those who declared none"}${u ? `, ${u} not known` : ""}`}>{d !== null && <>{u > 0 && <i className="u" style={{ flexGrow: u }}>{u > 50 && <b>{u}</b>}</i>}{n > d && <i style={{ flexGrow: n - d }}><b>{n - d}</b></i>}<i className="d" style={{ flexGrow: d }}><b>{d}</b></i></>}</span><small>{y}</small></li>)}</ol>
  </>);
}
