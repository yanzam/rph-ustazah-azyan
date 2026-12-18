import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const index=JSON.parse(readFileSync(new URL('../data/indeks-kod-kssm.json',import.meta.url),'utf8'))
const entries=runInNewContext(readFileSync(new URL('../backend/DskpDisemak.gs',import.meta.url),'utf8')+'\nDSKP_DISEMAK')

function kod(text) {
 return /^\d\.\d+(?:\.\d+)?(?= )/.exec(text)?.[0]
}
for(const [form, codes] of Object.entries(index)){
 const records=entries.map(row=>row[1]).filter(row=>row.tingkatan===form)
 const current=new Set(records.flatMap(row=>[kod(row.sk),...row.sp.map(kod)]))
 const groups=Object.keys(codes).filter(key=>key.split('.').length===2)
 const missing=groups.filter(group=>!current.has(group)||Object.keys(codes).some(key=>key.startsWith(group+'.')&&!current.has(key)))
 console.log('Tingkatan '+form+': '+(groups.length-missing.length)+'/'+groups.length+' kumpulan SK/SP diliputi.')
 console.log('Baki: '+missing.map(key=>key+' (PDF '+codes[key].join(', ')+')').join('; '))
}
