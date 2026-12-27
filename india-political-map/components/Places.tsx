"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Coverage } from "@/lib/places";
import { num } from "@/lib/fmt";
import directory from "@/data/directory/states.json";
import chennai from "@/data/chennai.json";

type IdName = [number,string];
type Row = [string,string,string];
type Ward = [number,string,string?];
type Council = [number,string,string,number,number,string,number,[number,string,string,number]?];
type Town = [number,string,string,number[],Ward[],[string,string]?];
type Village = [number,string,number,number[],number[],string,number,number];
type District = [IdName[],IdName[],Village[]];
type Source = [string,[string,Row[]][]][];
type Mode = "village" | "council" | "town" | "lists";
const states = directory as unknown as Record<string,{districts:[number,string,number,number,number][]; code:number}>;
const norm = (s:string) => s.normalize("NFC").toLowerCase().replace(/[\s.\-\u200b-\u200d]/gu,"");
const label = (name:string,local:string) => local ? name+" · "+local : name;
function Load<T>({file,children}:{file:string;children:(d:T)=>ReactNode}) {
  const [data,setData] = useState<{file:string; value?:T}>();
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    const ctrl=new AbortController();
    fetch("/data/"+file+".json",{signal:ctrl.signal}).then(r=>{
      if (!r.ok) throw Error(file);
      return r.json();
    }).then(value=>{if (!ctrl.signal.aborted) setData({file,value});})
      .catch(()=>{if(!ctrl.signal.aborted) setData({file});});
    return ()=>ctrl.abort();
  },[file,retry]);
  if (!data || file!==data.file) return <p role="status">Loading records…</p>;
  if (!data.value) return <p role="alert">Records did not load. <button type="button" className="link" onClick={()=>{setData(undefined);setRetry(r=>r+1);}}>Try again</button></p>;
  return children(data.value);
}

function Finder<T extends IdName | Council | Village | Town>({title,rows,detail,render,match,filter}:{title:string;rows:T[];detail:(r:T)=>string;render:(r:T)=>ReactNode;match?:(r:T)=>boolean;filter?:string}) {
  const [q,search]=useState(""), [id,select]=useState(0), [count,show]=useState(20), [missing,gap]=useState(false);
  const query=norm(q);
  const hits=rows.filter(r=>(!missing || !match?.(r)) && (!query || String(r[0])===query || norm(r[1]+" "+detail(r)).includes(query)));
  const picked=hits.find(r=>r[0]===id);
  return <div className="finder">
    <label>{title}<input className="in" type="search" autoComplete="off" value={q} placeholder="Name or LGD code" onChange={e=>{search(e.target.value);select(0);show(20);}}/></label>
    {match && <label className="missing"><input type="checkbox" checked={missing} onChange={e=>{gap(e.target.checked);select(0);show(20);}}/> {filter}</label>}
    <p role="status" className="small soft">{num(hits.length)} {hits.length===1?"match":"matches"}{!hits.length?" · Try a different spelling or code.":""}</p>
    {picked ? <div className="selection">
      <button className="link" onClick={()=>select(0)}>← Back to results</button>
      <h3>{picked[1]}</h3><p className="soft">LGD {picked[0]} · {detail(picked)}</p>
      {render(picked)}
    </div> : <>
      <ul className="options">{hits.slice(0,count).map(r=><li key={r[0]}><button onClick={()=>select(r[0])}>
        <b>{r[1]}</b><span className="small soft">LGD {r[0]} · {detail(r)}</span>
      </button></li>)}</ul>
      {hits.length>count && <button className="link" onClick={()=>show(count+40)}>Show more</button>}
    </>}
  </div>;
}
function WardList({list}:{list:Ward[]}) {
  const [q,search]=useState("");
  if (!list.length) return <p>No wards were linked to this body in the directory.</p>;
  const value=norm(q), numeric=/^\d+$/.test(value);
  const hits=list.filter(([id,n,name])=>{
    if(!value || String(id)===value || norm(n)===value) return true;
    if (!numeric) return norm(n).includes(value) || norm(name??"").includes(value);
    const number=norm(n).match(/^(?:ward(?:no|number)?)?0*(\d+)$/);
    return number && +number[1]===+value;
  });
  return <details open={list.length<41}><summary>{num(list.length)} directory wards</summary>
    {list.length>12 && <label>Ward number, code or name<input className="in" type="search" value={q} onChange={e=>search(e.target.value)}/></label>}
    {hits.length ? <div className="tw"><table><thead><tr><th>Ward</th><th>LGD code</th>{list.some(w=>w[2]) && <th>Directory name</th>}</tr></thead>
      <tbody>{hits.map(([id,n,name])=><tr key={id}><td>{n||"—"}</td><td>{id}</td>{name!==undefined && <td>{name}</td>}</tr>)}</tbody></table></div> : <p>No ward matches that entry.</p>}
  </details>;
}
function Members({rows,url,source,village=false}:{rows?:Row[];url:string;source:string;village?:boolean}) {
  if (!rows?.length) return <p>We could not match this list. <a href="/here/">Check My area</a>.</p>;
  return <details open><summary>{num(rows.length)} records · {source}</summary>
    <p className="small soft"><a href={url}>Published results</a>. The source may use a different year or ward numbering. Read its labels separately from the directory.</p>
    <ul className="mlcs">{rows.map(([a,b,c],i)=><li key={i}><b>{village?a:b}</b> · {village?b:/^\d/.test(a)?"Ward "+a:a}{c?" · "+c:""}</li>)}</ul>
  </details>;
}
function CouncilDetails({area,c}:{area:string;c:Council}) {
  const link=c[7];
  return <>
    {link ? <Load<{b:Source}> file={`v/${area}/${link[0]}`}>{v=><Members village rows={v.b.find(x=>x[0]===link[1])?.[1].find(x=>x[0]===link[2])?.[1]} url="https://egramswaraj.gov.in/ElectedRepresentativeReportVp.do" source="eGramSwaraj, election date unavailable"/>}</Load>
      : <p className="small soft">No eGramSwaraj list linked here. <a href={`/here/?state=${area}`}>Check other member lists</a>.</p>}
    {c[6] ? <Load<Record<number,Ward[]>> file={`places/${area}/w${Math.floor(c[0]/1000)}`}>{d=><WardList list={d[c[0]]??[]}/>}</Load> : <p>No ward records linked in this report.</p>}
  </>;
}
function TownDetails({area,t}:{area:string;t:Town}) {
  const link=t[5];
  return <>
    {t[0]===252294 ? <><Members rows={chennai.rows as Row[]} url={chennai.u} source="Greater Chennai Corporation, 27 December 2026"/><p>Wards 5, 59, 74, 122, 146, 165, 169 and 189 had no usable name.</p></> :
    link ? <Load<{t:Source;u:string;y:number|string}> file={area==="tamil-nadu"?"places/tamil-nadu/elected":"w/"+area}>{d=><Members rows={d.t.find(x=>x[0]===link[0])?.[1].find(x=>x[0]===link[1])?.[1]} url={d.u} source={"Election list, "+d.y}/>}</Load>
    : <p className="small soft">No municipal member list linked here. <a href={`/here/?state=${area}`}>Check My area</a>.</p>}
    <WardList list={t[4]}/>
  </>;
}
function Villages({area,district,data,councils,blocks}:{area:string;district:number;data:District;councils:Map<number,Council>;blocks:IdName[]}) {
  const [sub,setSub]=useState(0), [block,setBlock]=useState(0);
  const [subdistricts,localBlocks,villages]=data, subNames=new Map(subdistricts), blockNames=new Map(blocks);
  const names=(v:Village)=>[v[5],subNames.get(v[2]),...v[4].map(i=>blockNames.get(i))].filter(Boolean).join(" · ");
  const rows=villages.filter(v=>(!sub||v[2]===sub)&&(!block||v[4].includes(block)));
  return <>
    <div className="wrow">
      <label className="wsel"><span>Subdistrict</span><select value={sub} onChange={e=>setSub(+e.target.value)}><option value={0}>All subdistricts</option>{subdistricts.map(([id,n])=><option key={id} value={id}>{n} · {id}</option>)}</select></label>
      {!!localBlocks.length && <label className="wsel"><span>Development block</span><select value={block} onChange={e=>setBlock(+e.target.value)}><option value={0}>All blocks</option>{localBlocks.map(([id,n])=><option key={id} value={id}>{n} · {id}</option>)}</select></label>}
    </div>
    <Finder key={district+"-"+sub+"-"+block} title="Village" rows={rows} detail={names} match={v=>v[3].some(id=>councils.get(id)?.[7])} filter="Only villages without a linked eGramSwaraj list" render={v=>{
      const linked=v[3].map(i=>councils.get(i)).filter((c):c is Council=>!!c);
      return <>
        <p>{["Inhabited","Uninhabited","Forest"][v[6]]} · {["Rural","Urban","Rural and urban","Category unmapped"][v[7]]} · Subdistrict code {v[2]}</p>
        {!linked.length && <p>No panchayat or traditional body is linked in this report.</p>}
        {linked.map(c=><div key={c[0]}><h3>{label(c[1],c[5])}</h3><p className="soft">{c[2]} · LGD {c[0]}</p><CouncilDetails area={area} c={c}/></div>)}
      </>;
    }}/>
  </>;
}
function Rural({area,rows,mode}:{area:string;rows:Council[];mode:Mode}) {
  const [district,setDistrict]=useState(0);
  const lookup=useMemo(()=>new Map(rows.map(c=>[c[0],c])),[rows]);
  const detail=(c:Council)=>{
    const parent=lookup.get(c[3]), grand=parent && lookup.get(parent[3]);
    return [c[5],c[2],parent?.[1],grand?.[1],num(c[6])+" wards"].filter(Boolean).join(" · ");
  };
  if(mode==="council") return <Finder title="Panchayat or traditional body" rows={rows} detail={detail} match={c=>!!c[7]} filter="Only bodies without a linked eGramSwaraj list" render={c=><CouncilDetails area={area} c={c}/>}/>;
  return <>
    <label>District<select className="in" value={district} onChange={e=>setDistrict(+e.target.value)}><option value={0}>Choose a district</option>
      {states[area].districts.map(([id,n,,,count])=><option key={id} value={id}>{n} · {id} · {num(count)} villages</option>)}</select></label>
    {!!district && <Load<IdName[]> file={`places/${area}/blocks`}>{blocks=>
      <Load<District> key={district} file={`places/${area}/d${district}`}>{data=><Villages area={area} district={district} data={data} councils={lookup} blocks={blocks}/>}</Load>
    }</Load>}
  </>;
}
function ElectionLists({s}:{s:Coverage}) {
  const [q,search]=useState(""), [count,show]=useState(15);
  return <Load<{t:Source;u:string;y:number|string}> file={s.key==="tamil-nadu"?"places/tamil-nadu/elected":"w/"+s.key}>{data=>{
    const rows=data.t.flatMap(([district,towns])=>towns.map(([name,rs])=>({district,name,rs})));
    const results=rows.filter(r=>norm(r.name+" "+r.district).includes(norm(q)));
    return <div>
      <p className="small soft">These lists keep the spellings and scripts in the election results, including names we could not link to directory codes.{s.keralaGpLists>0 && " Kerala’s lists also include gram panchayats marked (GP)."}</p>
      <label>Search election lists by town or district<input className="in" type="search" value={q} onChange={e=>{search(e.target.value);show(15);}}/></label>
      <p role="status">{num(results.length)} lists</p>
      {results.slice(0,count).map(({district,name,rs})=>{
        const gcc=s.key==="tamil-nadu" && name===chennai.n;
        return <details key={district+"/"+name}><summary>{name} · {district} · {num(rs.length)} records</summary>
          <Members rows={rs} url={gcc ? chennai.u : data.u} source={gcc ? "Greater Chennai Corporation, 27 December 2026" : "Election list, "+data.y}/>
        </details>;
      })}
      {results.length>count && <button className="link" onClick={()=>show(count+20)}>Show more</button>}
    </div>;
  }}</Load>;
}
function Region({s}:{s:Coverage}) {
  const [mode,choose]=useState<Mode>(s.villages?"village":"town");
  const districts=new Map(states[s.key].districts.map(d=>[d[0],d[1]]));
  const options:[Mode,string,number][]=[["village","Villages",s.villages],["council","Panchayats and other bodies",s.gps+s.traditional+s.priWards],["town","Towns and wards",s.towns],["lists","Election lists",s.municipalLists+s.keralaGpLists]];
  return <section className="region">
    <h2>{s.name}</h2>
    <p className="soft">{num(s.districts)} districts · {num(s.villages)} villages · {num(s.towns)} urban bodies · <a href={`/here/?state=${s.key}`}>Find my representatives</a></p>
    <div className="wkind" role="group" aria-label="Directory type">{options.filter(o=>o[2]).map(([key,title])=><button key={key} aria-pressed={mode===key} onClick={()=>choose(key)}>{title}</button>)}</div>
    {s.key==="sikkim" && (mode==="town"||mode==="lists") && <p className="note">Gangtok’s 2026 election used wards 1 to 21. We found no winner for ward 17. The directory lists 19 wards in Gangtok and none in Pakyong or Soreng. Use Election lists for all nine councils.</p>}
    {s.key==="nagaland" && (mode==="town"||mode==="lists") && <p className="note">Only some wards have a named winner in the available results. The lists include the 2025 Pfutsero by-election and three by-elections in June 2026.</p>}
    {s.key==="delhi" && <p className="note">These are older LGD ward records. For the unified corporation’s 250 wards, use <a href="/here/?state=delhi">the Delhi election list</a>.</p>}
    {mode==="lists" ? <ElectionLists s={s}/> : mode==="town" ? <Load<Town[]> file={`places/${s.key}/towns`}>{rows=>
      <Finder title="Town or city" rows={rows} detail={t=>[t[2],...t[3].map(id=>districts.get(id)),num(t[4].length)+" wards"].filter(Boolean).join(" · ")}
        match={t=>!!t[5]} filter="Only towns without a linked member list" render={t=><TownDetails area={s.key} t={t}/>}/>
    }</Load> : <Load<Council[]> file={`places/${s.key}/councils`}>{rows=><Rural area={s.key} rows={rows} mode={mode}/>}</Load>}
  </section>;
}
export default function Places({areas}:{areas:Coverage[]}) {
  const [key,select]=useState("");
  const state=areas.find(s=>s.key===key);
  useEffect(()=>{
    const sync=()=>select(new URLSearchParams(location.search).get("state")??"");
    queueMicrotask(sync);
    addEventListener("popstate",sync);
    return ()=>removeEventListener("popstate",sync);
  },[]);
  return <>
    <label>State or union territory<select className="in" value={state?.key??""} onChange={e=>{
      const k=e.target.value;
      select(k);
      history.pushState(null,"",k?"?state="+k:"/places/");
    }}><option value="">Choose your state or UT</option>{areas.map(s=><option key={s.key} value={s.key}>{s.name}</option>)}</select></label>
    {state && <Region s={state} key={state.key}/>}
  </>;
}
