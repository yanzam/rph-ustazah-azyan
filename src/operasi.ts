import type { Slot } from './jadual'

export type Kelas = { id: string; nama: string; tingkatan: string; murid?: number }
export type Tempat = { id: string; nama: string }
export type Waktu = Omit<Slot, 'kelas'> & { kelasId: string; mataPelajaran: string }
/** Tarikh peperiksaan yang ditetapkan pengguna (UPSA / UASA). Backend lama tidak menghantar senarai ini. */
export type Peperiksaan = { id: string; kod: string; mula: string; tamat: string }
/** Program sekolah (julat tarikh): RPH pada hari ini tidak wajib. */
export type ProgramSekolah = { id: string; nama: string; mula: string; tamat: string }
export type Operasi = { kelas: Kelas[]; tempat: Tempat[]; jadual: Waktu[]; peperiksaan?: Peperiksaan[]; program?: ProgramSekolah[] }
export const hariMelayu = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
export const operasiKosong: Operasi = { kelas: [], tempat: [], jadual: [], peperiksaan: [], program: [] }

export function slotRph(data: Operasi): (Slot & { tingkatan: string; murid?: number; kelasId: string })[] {
  return data.jadual.flatMap(waktu => {
    const kelas = data.kelas.find(item => item.id === waktu.kelasId)
    return kelas ? [{ ...waktu, kelas: kelas.nama, tingkatan: kelas.tingkatan, murid: kelas.murid }] : []
  })
}
