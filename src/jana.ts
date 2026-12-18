import { kosong, bolehLengkap, type Rph } from './rph.ts'
import type { MingguSekolah } from './minggu.ts'

export type SlotJana = { id: string; hari: number; mula: string; tamat: string; kelas: string; tingkatan: string; murid?: number }

/** Nilai lalai elemen RPH, diambil daripada pilihan dalam template RPH. */
export const lalai = {
  peta: 'الير', aras: 'مڠيڠتي، مماهمي', kbat: 'اڤليكاسي', pentaksiran: 'ڤمرهاتين', pak21: '"Think Pair Share"',
  emk: 'نيلاي مورني', bbm: 'بوكو تيك س', nilai: 'كراجينن', rujukan: 'بوکو تيک س', refleksi: '',
}

/**
 * RPH yang dijana mengandungi maklumat kelas, tarikh, masa dan elemen lalai sahaja.
 * Kurikulum (SK, SP, objektif, kriteria) tidak diisi automatik untuk mana-mana tingkatan:
 * ia dipilih dalam borang. Minggu bukan PdP (orientasi, ujian, pengukuhan) mengambil topik daripada nota minggu.
 */
export function janaRph(slot: SlotJana, minggu: MingguSekolah, tarikh: string, tempat: string, hadir?: number): Rph {
  const r = kosong()
  Object.assign(r, {
    tarikh, minggu: String(minggu.minggu), tingkatan: slot.tingkatan, kelas: slot.kelas, mula: slot.mula, tamat: slot.tamat,
    kehadiran: slot.murid ? `${hadir ?? slot.murid} \\ ${slot.murid}` : '', tempat,
    peta: lalai.peta, aras: lalai.aras, kbat: lalai.kbat, pentaksiran: lalai.pentaksiran, pak21: lalai.pak21,
    emk: lalai.emk, bbm: lalai.bbm, nilai: lalai.nilai, rujukan: lalai.rujukan,
  })
  r.slotId = slot.id
  if (minggu.jenis !== 'pdp' && minggu.nota) {
    r.tajuk = minggu.nota.split('\n')[0]
    r.aktiviti = minggu.nota.split('\n').slice(1).join(' ')
  }
  r.status = bolehLengkap(r) ? 'Lengkap' : 'Draf'
  return r
}
