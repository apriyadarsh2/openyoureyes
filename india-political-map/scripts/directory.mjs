// Rebuild the public directory and coverage counts from the same snapshot on every release.
// No third-party request at build or page load. The archive contains data only.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const json = (file) => JSON.parse(read(file));
const from = (name) => json("public/data/" + name + ".json");
const archive = "data/directory/";
const manifest = json(archive + "manifest.json");
const checked = (path, sha) => {
  const b = read(archive + path);
  assert.equal(createHash("sha256").update(b).digest("hex"), sha, path);
  return b;
};
const states = JSON.parse(checked("states.json", manifest.summary));
const out = new URL("public/data/places/", root);
const write = (path, data) => writeFileSync(new URL(path + ".json", out), JSON.stringify(data));
for (const key of Object.keys(states)) mkdirSync(new URL(key + "/", out), {recursive:true});
const files = new Set();
const data = gunzipSync(Buffer.concat(manifest.chunks.map(([file, sha]) => checked(file, sha))));
let offset = 0;
while (offset < data.length) {
  const end = data.indexOf(10, offset);
  assert(end > offset);
  const [path, body] = JSON.parse(data.subarray(offset, end));
  assert(/^[a-z-]+\/(?:d\d+|w\d+|councils|blocks|towns)$/.test(path) && !files.has(path) && Object.hasOwn(states,path.split("/")[0]));
  files.add(path);
  write(path, body);
  offset = end + 1;
}
assert.equal(files.size,manifest.parts);
const ac = from("here/ac/seats"), national = from("here/national").mp, official = from("here/states").st;
const eci = json("data/eci-2024.json"), other = json("data/assembly-sources.json"), chennai = json("data/chennai.json");
const aliases = json("data/town-aliases.json");
const status = json("data/seat-status.json").ac;
const seats = json("data/constituencies.json"), members = from("w/index"), assemblies = [], coverage = [];
const trim = (n) => n.normalize("NFC").toLowerCase().replace(/[\s.\-\u200b-\u200d]/gu,"");
const townKey = (n) => trim(n.replace(/^(?:city corporation|municipal (?:corporation of|council)|नगर (?:पंचायत|पालिका परिषद|परिषद|निगम))[, ]+/iu,"").replace(/\s+(?:municipality|municipal (?:corporation|council)|nagar panchayat|n[.\s]*a[.\s]*c\.?)$/iu,""));
const unique = (arr, key) => {
  const map = new Map();
  for (const a of arr) { const k = key(a); if (k) map.set(k,map.has(k) ? null : a); }
  return map;
};
const exceptions=[];
const isGP = (name) => name.endsWith(" (GP)");
const post = /^(Mayor|Deputy Mayor|Chairperson|Vice chairperson|President|Chief councillor|Deputy chief councillor)$/i;
const sum = (a,f) => a.reduce((n,x)=>n+f(x),0);
const tab = (path) => from("places/" + path);
assert.equal(seats.length,543);
assert.equal(Object.keys(states).length,36);
assert.equal(Object.keys(national).length,543);
assert.equal(chennai.rows.length,192);
assert.equal(new Set(chennai.rows.map(r=>r[0])).size,192);
assert(chennai.rows.every(([w,n,p])=> +w>0 && +w<=200 && !/vacant|\d|@/i.test(n) && n.trim() && !p));
const privacy = /[6-9]\d{9}|\d{4}[ -]\d{4}[ -]\d{4}|[\w.+-]+@[\w-]+\./;
for (const [key, s] of Object.entries(states)) {
  const pcs = seats.filter(c=>c.s===s.name), rows = ac[key] ?? {}, info = members[key] ?? {};
  const nums = pcs.map(c=>eci[c.id]?.no ?? c.no).sort((a,b)=>a-b);
  assert(pcs.length && pcs.every(c=>national[c.id]?.st===s.name),s.name);
  assert.deepEqual(nums,Array.from({length:pcs.length},(_,i)=>i+1),s.name);
  assert.equal(new Set(pcs.map(c=>eci[c.id]?.name ?? c.n)).size,pcs.length);
  const f = ac[key] ? from("m/"+key) : {seats:[],vac:[]};
  const onFile = new Map([...f.seats,...f.vac].map(r=>[r[0],r[1]]));
  const maps = ac[key] ? from("here/"+(key==="telangana" ? key : "ac/"+key)) : {ac:[]};
  const geometry = new Map(maps.ac.map(r=>[r[0],r]));
  assert.equal(geometry.size,Object.keys(rows).length,key);
  for (const [id, [pc,,name]] of Object.entries(rows)) {
    const n = onFile.get(id) || name || (key==="telangana" && id==="jubilee-hills" ? "Jubilee Hills" : "");
    assert(n && pcs.some(c=>c.id===pc) && geometry.get(id)?.[1]===pc, key+"/"+id);
    const extra = onFile.has(id) ? "" : official[key]?.nm?.[id]?.[0] ?? other[key+"/"+id]?.n ?? "";
    assemblies.push([key,id,n,s.name,extra]);
    const empty = status[key+"/"+id]?.k==="vacant" || f.vac.some(a=>a[0]===id) || official[key]?.nv?.[id]==="", moved = status[key+"/"+id]?.k==="changed" || !!official[key]?.nv?.[id];
    if (!onFile.has(id) || empty || moved || !geometry.get(id).at(-1).length) {
      exceptions.push([key,id,n,s.name,!onFile.has(id) ? "No affidavit profile" : moved ? "Someone else holds the seat now" : empty ? "Empty now" : "",
        geometry.get(id).at(-1).length ? "" : id==="sangha" ? "Non-territorial seat" : "Shared map area"]);
    }
  }
  const townFile = info.n ? from("w/"+key) : {t:[]};
  if (key==="tamil-nadu" && !townFile.t.some(([,ts])=>ts.some(([n])=>/chennai/i.test(n)))) {
    townFile.t.push([chennai.district,[[chennai.n,chennai.rows]]]);
    townFile.t.sort(([a],[b])=>a.localeCompare(b));
    write(key+"/elected",townFile);
  } else if (key==="tamil-nadu") write(key+"/elected",townFile);
  const all = townFile.t.flatMap(([d,ts])=>ts.map(([n,rs])=>[d,n,rs]));
  const rural = all.filter(t=>isGP(t[1])), towns = all.filter(t=>!isGP(t[1]));
  if (["nagaland","sikkim"].includes(key) && townFile.u?.startsWith("/sources/#")) {
    assert.equal(towns.length,info.t);
    assert.equal(sum(towns,x=>x[2].length),info.n);
    for (const [,,rs] of towns) {
      assert.equal(new Set(rs.map(r=>r[0])).size,rs.length);
      assert(rs.every(([w,n])=>/^\d+$/.test(w) && +w>0 && n.trim() && !privacy.test(n)));
    }
  }
  const reps = [];
  if (info.v) for (const [zp,,count] of from("v/"+key+"/index")) {
    const list = from("v/"+key+"/"+zp).b.flatMap(([block,ps])=>ps.map(([n,r])=>[+zp,block,n,r.length]));
    assert.equal(sum(list,x=>x[3]),count,key+" district "+zp);
    reps.push(...list);
  }
  assert.equal(sum(reps,x=>x[3]),info.v ?? 0,key);
  const councils = tab(key+"/councils"), byId = new Map(councils.map(c=>[c[0],c]));
  const gpKey = (zp,block,name) => [zp,trim(block),trim(name)].join("|");
  const directoryKey = (c) => {
    const parent = byId.get(c[3]);
    if (!parent || c[4]!==3) return "";
    return gpKey(parent[4]===1 ? parent[0] : parent[3],parent[1],c[1]);
  };
  const names = unique(reps,r=>gpKey(...r)), councilNames = unique(councils,directoryKey);
  let links=0;
  // Two councils can share a name once spaces and dashes are ignored. Then only the name exactly as printed may link them.
  const exact = unique(reps,r=>[r[0],r[1],r[2]].join("|")), exactKey = (c) => { const p = byId.get(c[3]); return p && c[4]===3 ? [p[4]===1 ? p[0] : p[3],p[1],c[1]].join("|") : ""; }, exactCouncil = unique(councils,exactKey);
  for (const c of councils) {
    const id = directoryKey(c), match = id && (councilNames.get(id) && names.get(id) || exactCouncil.get(exactKey(c)) && exact.get(exactKey(c)));
    if (match) { c.push(match); links++; }
    if (c[6]) assert(files.has(key+"/w"+Math.floor(c[0]/1000)));
  }
  write(key+"/councils",councils);
  const urban = tab(key+"/towns");
  const printed = unique(towns,t=>townKey(t[1])), cities = unique(urban,t=>townKey(t[1]));
  const localNames = unique(urban,t=>townKey(t[2]));
  const linksByName = urban.map(t=>{
    const id=townKey(t[1]), alt=townKey(t[2]);
    const english=cities.get(id) && printed.get(id), local=localNames.get(alt) && printed.get(alt);
    return english && local && english!==local ? null : english || local;
  });
  // Names that differ in spelling or script: data/town-aliases.json, each pair checked by district, by sound and by the number of wards.
  const listed = new Map(towns.map(t=>[t[0]+"|"+t[1],t]));
  for (const [i,t] of urban.entries()) {
    const a = aliases.link[key]?.[t[0]]; if (!a) continue;
    const list = listed.get(a[0]+"|"+a[1]);
    if (!list) console.warn("town-aliases.json: no list "+key+" / "+a[0]+" / "+a[1]+" any more");      // a new list must not stop a release
    else linksByName[i] = list;
  }
  const shared = new Set(), used = new Set();
  for (const match of linksByName) if (match) {
    if (used.has(match)) shared.add(match);
    used.add(match);
  }
  let paired=0, noWards=0, uneven=0;
  for (const [index,t] of urban.entries()) {
    const r = linksByName[index];
    if (t[4].length===0) noWards++;
    if (!r || shared.has(r)) continue;
    // This is a link between lists, never an assignment of people to individual LGD wards.
    const wards = new Set(r[2].filter(x=>!post.test(x[0])).map(x=>x[0])).size;
    t.push([r[0],r[1],wards]);      // the ward count lets the page say when the list and the directory differ
    if (wards && wards!==t[4].length) uneven++;
    paired++;
  }
  write(key+"/towns",urban);
  // the English name beside each election list, so that a search in either script finds it
  write(key+"/names",Object.fromEntries(urban.filter(t=>t[5] && t[5][1]!==t[1]).map(t=>[t[5][0]+"|"+t[5][1],t[1]])));
  let wardCount = 0;
  for (const path of files) if (path.startsWith(key+"/w")) {
    const w = tab(path);
    for (const [i,list] of Object.entries(w)) {
      assert.equal(list.length,byId.get(+i)?.[6]);
      for (const row of list) if (privacy.test(row[1])) row[1]="";
      wardCount+=list.length;
    }
    write(path,w);
  }
  assert.equal(wardCount,s.priWards);
  assert.equal(sum(urban,t=>t[4].length),s.urbanWards);
  for (const [d,,sub,,count] of s.districts) {
    const [sd,,v] = tab(key+"/d"+d);
    // the councils that these villages belong to, and their parents: a phone need not load the whole state
    const need = new Set(); for (const x of v) for (let i of x[3]) for (let n=0; i && n<4 && byId.has(i); n++) { need.add(i); i = byId.get(i)[3]; }
    write(key+"/g"+d,[...need].map(i=>byId.get(i)));
    assert.equal(sd.length,sub);
    assert.equal(v.length,count);
  }
  coverage.push({key,name:s.name,pc:pcs.length,ac:Object.keys(rows).length,profiles:f.seats.length,vacancies:f.vac.length,
    districts:s.districts.length,subdistricts:s.subdistricts,villages:s.villages,towns:s.towns,urbanWards:s.urbanWards,
    gps:s.panchayats,priWards:s.priWards,traditional:s.traditional,municipalLists:towns.length,municipalRows:sum(towns,t=>t[2].length),
    wardLabels:sum(towns,t=>new Set(t[2].filter(r=>!post.test(r[0])).map(r=>r[0])).size),
    gpLists:reps.length,gpRows:info.v??0,keralaGpLists:rural.length,keralaGpRows:sum(rural,t=>t[2].length),paired,links,noWards,uneven,openLists:towns.length-paired,
    sharedMap:maps.ac.filter(a=>!a.at(-1).length).map(a=>a[0])});
}
coverage.sort((a,b)=>a.name.localeCompare(b.name));
assert.equal(assemblies.length,4123);
assert.equal(sum(coverage,s=>s.pc),543);
assert.equal(sum(coverage,s=>s.villages),manifest.files.villages.rows);
assert.equal(sum(coverage,s=>s.priWards),manifest.files.pri_local_body_wards.rows);
assert.equal(sum(coverage,s=>s.urbanWards),manifest.files.urban_local_body_wards.rows-16);
write("coverage",coverage);
write("assemblies",assemblies);
write("exceptions",exceptions);
write("sources",manifest);
const columns=Object.keys(coverage[0]).filter(k=>k!=="sharedMap");
writeFileSync(new URL("coverage.csv",out),[columns,...coverage.map(s=>columns.map(k=>s[k]))].map(r=>r.join(",")).join("\r\n")+"\r\n");
console.log("Coverage",Object.fromEntries(columns.slice(2).map(k=>[k,sum(coverage,s=>s[k])])));
