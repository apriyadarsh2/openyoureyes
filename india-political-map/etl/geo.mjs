import fs from 'fs';import {geoMercator,geoPath} from 'd3-geo';
const pc=JSON.parse(fs.readFileSync('pc2.geojson')),s=JSON.parse(fs.readFileSync('st2.geojson'));
const rew=g=>{for(const f of g.features){const ps=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;for(const p of ps)p.forEach((r,i)=>{let a=0;for(let k=0;k<r.length-1;k++)a+=(r[k+1][0]-r[k][0])*(r[k+1][1]+r[k][1]);const cw=a>0;if((i===0)!==cw)r.reverse()})}return g};
rew(pc);rew(s);
const W=640,H=720,pr=geoMercator().fitExtent([[4,4],[W-4,H-4]],pc),path=geoPath(pr).digits(1);
const o={w:W,h:H,pc:{},st:{}};
for(const f of pc.features)o.pc[f.properties.id]=path(f);
for(const f of s.features)o.st[f.properties.s]=path(f);
fs.writeFileSync('/home/claude/oye/public/data/map.json',JSON.stringify(o));console.log(JSON.stringify(o).length/1024|0,'KB',Object.keys(o.pc).length);
