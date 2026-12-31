import { readFileSync } from "node:fs";
export type Coverage = {
  key:string; name:string; pc:number; ac:number; profiles:number; vacancies:number;
  districts:number; subdistricts:number; villages:number; towns:number; urbanWards:number;
  gps:number; priWards:number; traditional:number; municipalLists:number; municipalRows:number;
  wardLabels:number; gpLists:number; gpRows:number; keralaGpLists:number; keralaGpRows:number;
  paired:number; links:number; noWards:number; uneven:number; openLists:number; sharedMap:string[];
};
export const areas: Coverage[] = JSON.parse(readFileSync("public/data/places/coverage.json","utf8"));
export const exceptions: [string,string,string,string,string,string][] = JSON.parse(readFileSync("public/data/places/exceptions.json","utf8"));
export const total = (fn:(s:Coverage)=>number) => areas.reduce((a,s)=>a+fn(s),0);
