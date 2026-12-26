import { growTree, parsePower, powerURL } from '../model.js';
import fs from 'node:fs';
const places={aarhus:[56.16,10.2],paris:[48.86,2.35],desmoines:[41.6,-93.6],fresno:[36.75,-119.8],melbourne:[-37.8,145],singapore:[1.35,103.8],nuuk:[64.18,-51.7],sahara:[23,10],tamanrasset:[24.38,4.32],cairo:[30.05,31.23],phoenix:[33.45,-112.07],reykjavik:[64.15,-21.94],lima:[-12.05,-77.04],copenhagen:[55.68,12.57],ocean:[45,-35],southpole:[-85,0],nairobi:[-1.29,36.8],tromso:[69.65,18.95]};
fs.mkdirSync('test/cache',{recursive:true});
await Promise.all(Object.entries(places).map(async([n,[a,o]])=>{const f=`test/cache/${n}.json`;if(!fs.existsSync(f)){const r=await fetch(powerURL(a,o,'2026-12-24'));if(!r.ok){console.log(n,r.status,(await r.text()).slice(0,200));return}fs.writeFileSync(f,await r.text())}}));
for(const n in places){const f=`test/cache/${n}.json`;if(!fs.existsSync(f))continue;const w=parsePower(JSON.parse(fs.readFileSync(f)));const t=growTree(w,'1981-01-01');
if(t.error){console.log(n,'ERR',t.error);continue}
const s=t.rings.filter(r=>r.whole).sort((a,b)=>a.vsAverage-b.vsAverage);const p=r=>`${r.year}:${(r.vsAverage*100).toFixed(0)}%(th${(r.thirst*100).toFixed(0)},ch${(r.chill*100).toFixed(0)})`;
console.log(n,'G',t.norm.G.toFixed(0),'narrow',s.slice(0,5).map(p).join(' '),'| wide',s.slice(-4).map(p).join(' '),'| last',t.rings.at(-1).year,(t.rings.at(-1).vsAverage*100).toFixed(0),'days missing',w.rain.filter(x=>!isFinite(x)).length)}
