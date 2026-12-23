import { useEffect, useState } from 'react'
import { ArrowLeft, CloudUpload, Download, ExternalLink, Image as Ikon, Share2 } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import type { Poster } from './poster.ts'

/** Butang "Poster" yang membuka pratonton poster cuti / peperiksaan. */
export function ButangPoster({ k, poster, kecil = false }: { k: Konteks; poster: Poster; kecil?: boolean }) {
  const [buka, setBuka] = useState(false)
  return <>
    <button className={'btn-garis btn-poster' + (kecil ? ' mini' : '')} onClick={() => setBuka(true)} title={'Jana poster: ' + poster.tajuk}><Ikon size={kecil ? 14 : 16} />Poster</button>
    {buka && <PratontonPoster k={k} poster={poster} tutup={() => setBuka(false)} />}
  </>
}

export function PratontonPoster({ k, poster, tutup }: { k: Konteks; poster: Poster; tutup: () => void }) {
  const [hasil, setHasil] = useState<{ blob: Blob; url: string; nama: string }>()
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [drive, setDrive] = useState<{ url: string; nama?: string }>()
  useEffect(() => {
    let aktif = true, url = ''
    void import('./poster.ts').then(async m => {
      const blob = await m.blobPoster(await m.janaPoster(poster))
      url = URL.createObjectURL(blob)
      if (aktif) setHasil({ blob, url, nama: m.namaFailPoster(poster) })
    }).catch(e => { if (aktif) setRalat(e instanceof Error ? e.message : 'Poster gagal dijana.') })
    return () => { aktif = false; if (url) URL.revokeObjectURL(url) }
  }, [poster])

  const fail = hasil && new File([hasil.blob], hasil.nama, { type: 'image/png' })
  const bolehKongsi = !!fail && typeof navigator.canShare === 'function' && navigator.canShare({ files: [fail] })
  function muatTurun() {
    if (!hasil) return
    const a = document.createElement('a')
    a.href = hasil.url; a.download = hasil.nama
    document.body.append(a); a.click(); a.remove()
  }
  async function simpanDrive() {
    if (!hasil) return
    setSibuk(true); setRalat('')
    try {
      const png = await new Promise<string>((ok, gagal) => {
        const r = new FileReader()
        r.onload = () => ok(String(r.result).split(',')[1])
        r.onerror = () => gagal(new Error('Poster tidak dapat dibaca.'))
        r.readAsDataURL(hasil.blob)
      })
      const balas = await k.akses('drive.poster', { png, nama: hasil.nama, tarikh: poster.mula, minggu: poster.folderMinggu })
      if (balas.drive) { setDrive(balas.drive); k.maklum('Poster disimpan ke Google Drive.') }
    } catch (e) { setRalat(e instanceof Error ? e.message : 'Muat naik gagal.') }
    finally { setSibuk(false) }
  }
  async function kongsi() {
    if (!fail) return
    try { await navigator.share({ files: [fail], title: poster.tajuk }) } catch { /* dibatalkan */ }
  }

  return <div className="lapisan gelap" role="dialog" aria-modal="true" aria-label="Pratonton poster">
    <div className="panel-pratonton panel-poster">
      <header className="alat-pratonton">
        <button className="btn-garis" onClick={tutup}><ArrowLeft size={16} />Kembali</button>
        <div className="kumpulan-btn">
          {bolehKongsi && <button className="btn-garis" onClick={kongsi}><Share2 size={16} />Kongsi</button>}
          <button className="btn-garis" disabled={!hasil || sibuk} onClick={simpanDrive}><CloudUpload size={16} />{sibuk ? 'Menghantar…' : drive ? 'Hantar semula' : 'Hantar GDrive'}</button>
          <button className="btn-utama" disabled={!hasil} onClick={muatTurun}><Download size={16} />Muat turun</button>
        </div>
      </header>
      {ralat && <p role="alert" className="ralat-blok">{ralat}</p>}
      {!hasil && !ralat && <p role="status" className="memuat">Menyediakan poster…</p>}
      {drive && <p className="redup tengah"><a href={drive.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Buka {drive.nama ?? 'poster'} dalam Google Drive</a></p>}
      {hasil && <img className="gambar-poster" src={hasil.url} alt={'Poster ' + poster.tajuk} />}
    </div>
  </div>
}
