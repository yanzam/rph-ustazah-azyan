import type { Slot } from './jadual'

export type Kelas = { id: string; nama: string; tingkatan: string; murid?: number }
export type Tempat = { id: string; nama: string }
export type Waktu = Omit<Slot, 'kelas'> & { kelasId: string; mataPelajaran: string }
export type Operasi = { kelas: Kelas[]; tempat: Tempat[]; jadual: Waktu[] }
export const hariMelayu = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
export const operasiKosong: Operasi = { kelas: [], tempat: [], jadual: [] }

export function slotRph(data: Operasi): (Slot & { tingkatan: string; murid?: number; kelasId: string })[] {
  return data.jadual.flatMap(waktu => {
    const kelas = data.kelas.find(item => item.id === waktu.kelasId)
    return kelas ? [{ ...waktu, kelas: kelas.nama, tingkatan: kelas.tingkatan, murid: kelas.murid }] : []
  })
}
