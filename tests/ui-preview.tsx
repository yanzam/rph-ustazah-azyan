import React from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen } from 'lucide-react'
import { ModulRph, type Rph } from '../src/ModulRph'
import { operasiKosong } from '../src/operasi'
import '../src/style.css'
const data = [{id:'ui-1',tajuk:'UJIAN UI — Semakan sambungan PDF',tarikh:'2027-01-04',minggu:'1',kelas:'UJIAN',status:'Lengkap'}, {id:'ui-2',tajuk:'Beriman kepada Malaikat',tarikh:'2027-01-04',minggu:'1',kelas:'UJIAN',status:'Draf'}] as Rph[]
async function akses(action:string) {
  if (action === 'rph.senarai') return {rekod:data}
  if (action === 'rph.rujukan') return {dskp:[],takwim:[]}
  if (action === 'operasi.senarai') return {operasi:operasiKosong}
  if (action === 'drive.mod') return {autoPdf:false}
  throw new Error('Pratonton UI sahaja. Penyimpanan data dinyahaktifkan.')
}
createRoot(document.getElementById('root')!).render(<main><section className="panel workspace"><p role="note">Pratonton UI setempat · Data ujian · Tiada sambungan akaun</p><header className="brand"><div className="logo"><BookOpen /><span>☾</span></div><div><h1>RPH USTAZAH AZYAN</h1><p className="subject">PENDIDIKAN ISLAM</p></div></header><h2 className="greeting">Assalamualaikum, Ustazah 🌷</h2><ModulRph akses={akses}/><details className="drive"><summary><span className="drive-symbol">△</span><span><strong>Google Drive</strong><small>Belum disemak</small></span><span className="drive-settings">Urus sambungan</span></summary><p>Sambungan akaun tidak digunakan dalam pratonton UI.</p></details></section></main>)
