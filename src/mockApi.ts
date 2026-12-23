// Backend olok-olok untuk pembangunan setempat sahaja (npm run dev tanpa VITE_API_URL). PIN: 123456
import type { Balasan } from './api.ts'

type Stor = { rekod: Record<string, unknown>[]; operasi: { kelas: Record<string, unknown>[]; tempat: Record<string, unknown>[]; jadual: Record<string, unknown>[]; peperiksaan?: Record<string, unknown>[] }; autoPdf: boolean; drive: string }
const KUNCI = 'rph-mock'
function baca(): Stor {
  const asal = localStorage.getItem(KUNCI)
  if (asal) return JSON.parse(asal)
  return { rekod: [], operasi: { kelas: [], tempat: ['بيليق درجه', 'سوراو', 'بيليق ڤنديديقن إسلام'].map(nama => ({ id: crypto.randomUUID(), nama })), jadual: [] }, autoPdf: false, drive: '' }
}
const tulis = (s: Stor) => localStorage.setItem(KUNCI, JSON.stringify(s))

export async function mockRequest(action: string, p: Record<string, unknown>): Promise<Balasan> {
  await new Promise(r => setTimeout(r, 120))
  const s = baca()
  const ralat = (mesej: string) => { throw new Error(mesej) }
  switch (action) {
    case 'masuk': return p.pin === '123456' ? { token: 'mock' } : ralat('PIN tidak sah.')
    case 'keluar': return {}
    case 'rph.senarai': return { rekod: s.rekod as never }
    case 'rph.rujukan': return { dskp: [] }
    case 'rph.simpan': {
      const versi = new Date().toISOString()
      const rekod = p.rekod as Record<string, unknown>
      if (p.id) {
        const i = s.rekod.findIndex(r => r.id === p.id)
        if (i < 0) ralat('Rekod RPH tidak ditemui.')
        s.rekod[i] = { ...rekod, id: p.id, versi, drive: s.rekod[i].drive }
        tulis(s)
        return { id: String(p.id), versi }
      }
      const id = crypto.randomUUID()
      s.rekod.push({ ...rekod, id, versi })
      tulis(s)
      return { id, versi }
    }
    case 'rph.padam': s.rekod = s.rekod.filter(r => r.id !== p.id); tulis(s); return {}
    case 'noti.status': return { aktif: false }
    case 'noti.kunci': case 'noti.langgan': case 'noti.uji': case 'noti.henti': return ralat('Notifikasi push hanya berfungsi pada laman sebenar.')
    case 'operasi.senarai': return { operasi: s.operasi as never }
    case 'operasi.simpan': {
      const jenis = p.jenis as keyof Stor['operasi']
      const item: Record<string, unknown> = { ...(p.item as Record<string, unknown>), id: (p.id as string) || crypto.randomUUID() }
      if (jenis === 'jadual') item.mataPelajaran = 'Pendidikan Islam'
      const senarai = (s.operasi[jenis] ??= [])
      const i = senarai.findIndex(x => x.id === item.id)
      if (i >= 0) senarai[i] = item; else senarai.push(item)
      tulis(s)
      return { id: String(item.id) }
    }
    case 'operasi.padam': {
      const jenis = p.jenis as keyof Stor['operasi']
      s.operasi[jenis] = (s.operasi[jenis] ?? []).filter(x => x.id !== p.id)
      tulis(s)
      return {}
    }
    case 'drive.mod': if (typeof p.autoPdf === 'boolean') { s.autoPdf = p.autoPdf; tulis(s) } return { autoPdf: s.autoPdf }
    case 'drive.status': case 'drive.uji': {
      const pautan = String(p.pautan || s.drive)
      return pautan ? { id: 'mock', nama: 'RPH 2027 (olok-olok)', pautan, status: 'Disambungkan' } : { status: 'Belum disambungkan' }
    }
    case 'drive.simpan': s.drive = String(p.pautan); tulis(s); return { id: 'mock', nama: 'RPH 2027 (olok-olok)', pautan: s.drive, status: 'Disambungkan' }
    case 'drive.putus': s.drive = ''; tulis(s); return { status: 'Belum disambungkan' }
    case 'drive.poster': {
      if (!s.drive) throw new Error('Sambungkan folder Google Drive dahulu (Tetapan).')
      const failId = 'mock-' + crypto.randomUUID().slice(0, 8)
      return { drive: { url: 'https://drive.google.com/file/d/' + failId, failId, nama: String(p.nama) } }
    }
    case 'drive.pdf': case 'drive.minggu': {
      if (!s.drive) throw new Error('Sambungkan folder Google Drive dahulu (Tetapan).')
      const senarai = Array.isArray(p.rph) ? (p.rph as { id: string; versi: string }[]) : [{ id: String(p.id), versi: String(p.versi) }]
      const rekod = senarai.map(x => s.rekod.find(r => r.id === x.id && r.versi === x.versi))
      if (rekod.some(r => !r)) throw new Error('Muat semula senarai dan pilih versi terkini RPH.')
      if (rekod.some(r => r!.status !== 'Lengkap')) throw new Error('Semua RPH mesti Lengkap sebelum dimuat naik.')
      const gabungan = Array.isArray(p.rph)
      const failId = 'mock-' + crypto.randomUUID().slice(0, 8)
      const nama = gabungan ? 'MINGGU ' + p.minggu + ' (' + p.mula + ' - ' + p.tamat + ').pdf' : String(rekod[0]!.kelas) + ' ' + rekod[0]!.tarikh + ' PAI.pdf'
      const drive = { url: 'https://drive.google.com/file/d/' + failId, failId, nama, ...(gabungan ? { gabungan: true } : {}) }
      rekod.forEach(r => { r!.drive = { ...drive, versi: r!.versi } })
      tulis(s)
      return { drive }
    }
    case 'dskp.import': return { diimport: 0, dilangkau: 0 }
    case 'ai.status': return { aktif: true, kiraan: 0, had: 40 }
    case 'ai.kunci': return { aktif: !!p.kunci }
    case 'ai.jana': {
      // Olok-olok: pilih baris templat secara tetap supaya aliran boleh diuji tanpa Gemini.
      const d = p.data as { objektif: string; aktiviti: string[]; pilihan: Record<string, string[]> }
      const item = d.aktiviti.filter(a => !/^[A-Z&\s\d]+$/.test(a))
      return { model: 'olok-olok', ai: {
        kriteria: d.objektif.split('\n').filter(Boolean).map(o => 'داڤت ' + o.replace(/^\d+\.\s*/, '')),
        aktiviti: [item[1], item[8], item[12], item[16], item.at(-6)].filter(Boolean) as string[],
        ...Object.fromEntries(Object.entries(d.pilihan).map(([k, v]) => [k, v.slice(0, 2)])),
      } }
    }
  }
  return ralat('Tindakan tidak dikenali: ' + action)
}
