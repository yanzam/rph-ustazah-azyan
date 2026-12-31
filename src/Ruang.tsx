import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Archive, CalendarDays, CalendarRange, LayoutDashboard, LogOut, Settings, Sparkles } from 'lucide-react'
import type { Akses } from './api.ts'
import { operasiKosong, type Operasi } from './operasi.ts'
import { normal, type Rph } from './rph.ts'
import type { Dskp } from './kurikulum.ts'
import { selarasHariSekolah } from './notifikasi.ts'
import { mingguSemasa, type MingguSekolah } from './minggu.ts'
import { Utama } from './halaman/Utama.tsx'
import { JanaRph } from './halaman/JanaRph.tsx'
import { Arkib } from './halaman/Arkib.tsx'
import { JadualMengajar } from './halaman/JadualMengajar.tsx'
import { Takwim } from './halaman/Takwim.tsx'
import { Tetapan } from './halaman/Tetapan.tsx'
import { BorangRph } from './BorangRph.tsx'
import { PratontonRph } from './PratontonRph.tsx'

export type Halaman = 'utama' | 'jana' | 'arkib' | 'jadual' | 'takwim' | 'tetapan'
export type Konteks = {
  akses: Akses
  rekod: Rph[]
  operasi: Operasi
  dskp: Dskp[]
  autoPdf: boolean
  setAutoPdf: (nilai: boolean) => void
  minggu: MingguSekolah
  setMinggu: (m: MingguSekolah) => void
  muatRekod: () => Promise<void>
  muatOperasi: () => Promise<void>
  buka: (h: Halaman) => void
  edit: (r: Rph) => void
  pratonton: (r: Rph) => void
  simpan: (r: Rph, senyap?: boolean) => Promise<Rph>
  maklum: (teks: string, ralat?: boolean) => void
}

const menu: { id: Halaman; label: string; ikon: ReactNode; mudah?: boolean }[] = [
  { id: 'utama', label: 'Utama', ikon: <LayoutDashboard />, mudah: true },
  { id: 'jana', label: 'Jana RPH', ikon: <Sparkles />, mudah: true },
  { id: 'arkib', label: 'Arkib RPH', ikon: <Archive />, mudah: true },
  { id: 'jadual', label: 'Jadual Mengajar', ikon: <CalendarRange />, mudah: true },
  { id: 'takwim', label: 'Takwim 2027', ikon: <CalendarDays />, mudah: true },
  { id: 'tetapan', label: 'Tetapan', ikon: <Settings />, mudah: true },
]

export function Ruang({ akses, keluar }: { akses: Akses; keluar: () => void }) {
  const [halaman, setHalaman] = useState<Halaman>('utama')
  const [rekod, setRekod] = useState<Rph[]>([])
  const [operasi, setOperasi] = useState<Operasi>(operasiKosong)
  const [dskp, setDskp] = useState<Dskp[]>([])
  const [autoPdf, setAutoPdf] = useState(false)
  const [minggu, setMinggu] = useState<MingguSekolah>(() => mingguSemasa())
  const [borang, setBorang] = useState<Rph>()
  const [lihat, setLihat] = useState<Rph>()
  const [mesej, setMesej] = useState<{ teks: string; ralat?: boolean }>()

  const maklum = useCallback((teks: string, ralat?: boolean) => {
    setMesej({ teks, ralat })
    window.setTimeout(() => setMesej(semasa => semasa?.teks === teks ? undefined : semasa), ralat ? 7000 : 3500)
  }, [])
  const muatRekod = useCallback(async () => {
    const hasil = await akses('rph.senarai')
    setRekod((hasil.rekod ?? []).map(normal).sort((a, b) => (b.tarikh + b.mula).localeCompare(a.tarikh + a.mula)))
  }, [akses])
  const muatOperasi = useCallback(async () => {
    const hasil = await akses('operasi.senarai')
    setOperasi(hasil.operasi ?? operasiKosong)
  }, [akses])

  useEffect(() => {
    void (async () => {
      try {
        await Promise.all([
          muatRekod(), muatOperasi(),
          selarasHariSekolah(akses).catch(() => undefined),
          akses('rph.rujukan').then(h => setDskp(h.dskp ?? [])).catch(() => setDskp([])),
          akses('drive.mod').then(h => setAutoPdf(h.autoPdf === true)).catch(() => undefined),
        ])
      } catch (error) {
        maklum(error instanceof Error ? error.message : 'Data tidak dapat dimuatkan.', true)
      }
    })()
  }, [])

  async function simpan(r: Rph, senyap = false): Promise<Rph> {
    const { id, versi, drive, ...kandungan } = r
    const hasil = await akses('rph.simpan', { id, versi, rekod: kandungan })
    const disimpan = { ...r, id: hasil.id ?? id, versi: hasil.versi ?? versi }
    if (autoPdf && r.status === 'Lengkap' && disimpan.id && disimpan.versi) {
      try {
        const penjana = await import('./dokumen.ts')
        const { halaman } = await penjana.sediakanDokumen(disimpan)
        await akses('drive.pdf', { id: disimpan.id, versi: disimpan.versi, pdf: await penjana.kodPdfRph(halaman) })
      } catch (error) {
        maklum('RPH disimpan, tetapi PDF belum dimuat naik ke Google Drive. ' + (error instanceof Error ? error.message : ''), true)
      }
    }
    if (!senyap) await muatRekod()
    return disimpan
  }

  const k: Konteks = {
    akses, rekod, operasi, dskp, autoPdf, setAutoPdf, minggu, setMinggu, muatRekod, muatOperasi, maklum, simpan,
    buka: h => { setHalaman(h); window.scrollTo({ top: 0 }) },
    edit: r => setBorang(r), pratonton: r => setLihat(r),
  }
  const tajuk = menu.find(m => m.id === halaman)?.label

  return <div className="ruang">
    <aside className="sisi">
      <div className="jenama"><img className="logo-kecil" src={`${import.meta.env.BASE_URL}logo-rph.webp`} width="96" height="96" alt="" /><div><strong>RPH Ustazah Azyan</strong><small>Pendidikan Islam</small></div></div>
      <p className="sisi-tajuk">RPH SAYA</p>
      <nav>{menu.map(m => <button key={m.id} className={halaman === m.id ? 'aktif' : ''} onClick={() => k.buka(m.id)}>{m.ikon}{m.label}</button>)}</nav>
      <button className="keluar" onClick={keluar}><LogOut />Log keluar</button>
    </aside>
    <div className="utama">
      <header className="atas">
        <h1>{tajuk}</h1>
        <button className="cip-minggu" onClick={() => k.buka('jana')}><CalendarDays size={15} />Minggu {minggu.minggu} · 2027</button>
      </header>
      <main className="kandungan">
        {halaman === 'utama' ? <Utama k={k} /> :
          halaman === 'jana' ? <JanaRph k={k} /> :
          halaman === 'arkib' ? <Arkib k={k} /> :
          halaman === 'jadual' ? <JadualMengajar k={k} /> :
          halaman === 'takwim' ? <Takwim k={k} /> : <Tetapan k={k} keluar={keluar} />}
      </main>
    </div>
    <nav className="bawah">{menu.filter(m => m.mudah).map(m => <button key={m.id} className={halaman === m.id ? 'aktif' : ''} onClick={() => k.buka(m.id)}>{m.ikon}<span>{m.label.replace(' Mengajar', '').replace(' RPH', '').replace(' 2027','')}</span></button>)}</nav>
    {borang && <BorangRph k={k} asal={borang} tutup={() => setBorang(undefined)} />}
    {lihat && <PratontonRph k={k} rekod={lihat} tutup={() => setLihat(undefined)} />}
    {mesej && <div className={'toast' + (mesej.ralat ? ' ralat' : '')} role={mesej.ralat ? 'alert' : 'status'}>{mesej.teks}</div>}
  </div>
}
