import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import type { Konteks } from './Ruang.tsx'
import { aktifkan, jenisLalai, langgananSemasa, matikan, perluSkrinUtama, sokongPush, type JenisNoti } from './notifikasi.ts'

const pilihan: { kunci: keyof JenisNoti; tajuk: string; nota: string }[] = [
  { kunci: 'harian', tajuk: 'RPH belum siap', nota: 'Pagi 6:45 untuk hari ini, malam 8:30 untuk hari sekolah esok. Hanya jika ada RPH belum lengkap.' },
  { kunci: 'jumaat', tajuk: 'Hujung minggu (Jumaat)', nota: 'Jumaat 3:00 petang: ringkasan RPH minggu depan dan baki minggu ini.' },
  { kunci: 'kelas', tajuk: 'Waktu kelas', nota: '10 minit sebelum setiap kelas, dengan status RPH kelas itu.' },
]

export function NotifikasiTetapan({ k }: { k: Konteks }) {
  const [aktif, setAktif] = useState<boolean | null>(null)
  const [jenis, setJenis] = useState<JenisNoti>(jenisLalai)
  const [sibuk, setSibuk] = useState(false)
  const sokong = sokongPush()
  const skrinUtama = perluSkrinUtama()
  const ditolak = sokong && Notification.permission === 'denied'

  useEffect(() => {
    void (async () => {
      const sub = await langgananSemasa().catch(() => null)
      if (!sub) { setAktif(false); return }
      try {
        const s = await k.akses('noti.status', { endpoint: sub.endpoint })
        setAktif(!!s.aktif)
        if (s.jenis) setJenis(s.jenis)
      } catch { setAktif(false) }
    })()
  }, [])

  async function jalankan(tugas: () => Promise<void>) {
    setSibuk(true)
    try { await tugas() } catch (error) { k.maklum(error instanceof Error ? error.message : 'Operasi gagal.', true) }
    finally { setSibuk(false) }
  }
  const hidupkan = (j = jenis) => jalankan(async () => {
    const hasil = await aktifkan(k.akses, j)
    setJenis(hasil); setAktif(true)
    k.maklum('Notifikasi diaktifkan pada peranti ini.')
  })
  const togol = (kunci: keyof JenisNoti, nilai: boolean) => {
    const baru = { ...jenis, [kunci]: nilai }
    setJenis(baru)
    if (aktif) void hidupkan(baru)
  }

  let status = 'Menyemak…'
  if (!sokong) status = 'Pelayar ini tidak menyokong notifikasi'
  else if (skrinUtama) status = 'Tambah ke Skrin Utama dahulu'
  else if (ditolak) status = 'Disekat dalam tetapan peranti'
  else if (aktif !== null) status = aktif ? 'Aktif pada peranti ini' : 'Belum diaktifkan'

  return <section className="kad">
    <h3>Notifikasi</h3>
    <p className="redup">Peringatan dihantar ke telefon walaupun aplikasi ditutup. Aktifkan pada setiap peranti yang mahu menerima notifikasi.</p>
    <div className={'status-drive' + (aktif ? ' ok' : '')}><span><small>Status</small><b>{status}</b></span></div>
    {skrinUtama && <p className="nota-khas">Di iPhone: tekan butang Kongsi di Safari, pilih <b>Add to Home Screen</b>, kemudian buka RPH dari ikon itu dan aktifkan di sini.</p>}
    {ditolak && <p className="nota-khas">Notifikasi telah disekat. Benarkan semula dalam Tetapan telefon (Notifikasi → RPH AZYAN) atau tetapan laman pelayar.</p>}
    <ul className="pilihan-noti">
      {pilihan.map(p => <li key={p.kunci}><label>
        <input type="checkbox" checked={jenis[p.kunci]} disabled={sibuk} onChange={e => togol(p.kunci, e.target.checked)} />
        <span><b>{p.tajuk}</b><small>{p.nota}</small></span>
      </label></li>)}
    </ul>
    <div className="kumpulan-btn">
      {aktif ? <>
        <button className="btn-garis kecil" disabled={sibuk} onClick={() => jalankan(async () => {
          const sub = await langgananSemasa()
          if (!sub) throw new Error('Langganan tidak ditemui. Aktifkan semula.')
          await k.akses('noti.uji', { endpoint: sub.endpoint })
          k.maklum('Notifikasi ujian dihantar. Ia akan muncul dalam beberapa saat.')
        })}><Bell size={14} />Hantar ujian</button>
        <button className="btn-garis kecil bahaya" disabled={sibuk} onClick={() => jalankan(async () => {
          await matikan(k.akses); setAktif(false); k.maklum('Notifikasi dimatikan pada peranti ini.')
        })}><BellOff size={14} />Matikan</button>
      </> : <button className="btn-utama kecil" disabled={sibuk || !sokong || skrinUtama || ditolak || aktif === null} onClick={() => hidupkan()}><Bell size={14} />Aktifkan notifikasi</button>}
    </div>
  </section>
}
