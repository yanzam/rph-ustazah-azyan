import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'

const pecahBaris = (teks: string) => teks.split('\n')
const pecahItem = (teks: string) => teks.split('،').map(t => t.trim()).filter(Boolean)

/**
 * Senarai baris (satu baris = satu item dalam jadual RPH).
 * Setiap baris boleh ditanda untuk dipadam serentak, dipadam terus dengan ×, atau diedit.
 */
export function SenaraiBaris({ nilai, ubah, label, pilihan, setPilihan, padamDipilih }: {
  nilai: string; ubah: (v: string) => void; label: string
  /** Pilihan (untuk dipadam) dikawal dari luar, contohnya objektif yang turut menanda kriteria. */
  pilihan?: Set<number>; setPilihan?: (s: Set<number>) => void
  /** Ganti cara memadam baris yang dipilih (contohnya turut memadam kriteria berkaitan). */
  padamDipilih?: (indeks: Set<number>) => void
}) {
  const [barisBaru, setBarisBaru] = useState(false)
  const baris = [...(nilai ? pecahBaris(nilai) : []), ...(barisBaru ? [''] : [])]
  const [pilihanSendiri, setPilihanSendiri] = useState<Set<number>>(new Set())
  const dipilih = pilihan ?? pilihanSendiri
  const setDipilih = setPilihan ?? setPilihanSendiri
  const tetap = (senarai: string[]) => { setDipilih(new Set()); setBarisBaru(false); ubah(senarai.join('\n')) }
  const tanda = (i: number, ya: boolean) => { const s = new Set(dipilih); if (ya) s.add(i); else s.delete(i); setDipilih(s) }
  const semua = baris.length > 0 && dipilih.size === baris.length

  return <div className="senarai-item">
    {baris.length > 0 && <div className="alat-baris">
      <label><input type="checkbox" checked={semua} onChange={e => setDipilih(e.target.checked ? new Set(baris.map((_, i) => i)) : new Set())} />Pilih semua</label>
      <button type="button" className="btn-padam" disabled={!dipilih.size} onClick={() => { if (padamDipilih) { padamDipilih(new Set(dipilih)); setBarisBaru(false) } else tetap(baris.filter((_, i) => !dipilih.has(i))) }}>
        <Trash2 size={14} />Padam dipilih{dipilih.size ? ' (' + dipilih.size + ')' : ''}</button>
    </div>}
    <ol>
      {baris.map((b, i) => <li key={i} className={dipilih.has(i) ? 'dipilih' : ''}>
        <input type="checkbox" aria-label={'Pilih ' + label + ' ' + (i + 1)} checked={dipilih.has(i)} onChange={e => tanda(i, e.target.checked)} />
        <span className="no">{i + 1}</span>
        <input dir="auto" value={b} aria-label={label + ' ' + (i + 1)} onChange={e => { const s = [...baris]; s[i] = e.target.value; setBarisBaru(false); ubah(s.join('\n')) }} />
        <button type="button" className="btn-x" aria-label={'Padam ' + label + ' ' + (i + 1)} onClick={() => tetap(baris.filter((_, j) => j !== i))}><X size={15} /></button>
      </li>)}
    </ol>
    <button type="button" className="btn-tambah-baris" onClick={() => { if (nilai) ubah(nilai + '\n'); else setBarisBaru(true) }}><Plus size={14} />Tambah baris</button>
  </div>
}

/** Nilai elemen RPH sebagai cip: tambah daripada senarai template, padam dengan satu klik. */
export function ChipPilihan({ nilai, ubah, pilihan, label }: { nilai: string; ubah: (v: string) => void; pilihan: string[]; label: string }) {
  const item = pecahItem(nilai)
  const [teks, setTeks] = useState('')
  const tetap = (senarai: string[]) => ubah([...new Set(senarai)].join('، '))
  const tambahTeks = () => { if (teks.trim()) { tetap([...item, teks.trim()]); setTeks('') } }
  const baki = pilihan.filter(p => p.trim() && !item.includes(p.trim()))

  return <div className="cip-pilihan">
    {item.length > 0 && <div className="cip-senarai">
      {item.map(v => <span key={v} className="cip-nilai" dir="auto">{v}<button type="button" aria-label={'Padam ' + v} onClick={() => tetap(item.filter(x => x !== v))}><X size={13} /></button></span>)}
      {item.length > 1 && <button type="button" className="btn-kosong" onClick={() => ubah('')}>Padam semua</button>}
    </div>}
    <div className="cip-tambah">
      <select aria-label={'Tambah ' + label} value="" onChange={e => { if (e.target.value) tetap([...item, e.target.value]) }}>
        <option value="">＋ Pilih daripada template</option>
        {baki.map(p => <option key={p} value={p.trim()}>{p}</option>)}
      </select>
      <input dir="auto" placeholder="atau taip sendiri" value={teks} onChange={e => setTeks(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); tambahTeks() } }} onBlur={tambahTeks} />
    </div>
  </div>
}
