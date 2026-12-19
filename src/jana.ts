import { kosong, bolehLengkap, type Rph } from './rph.ts'
import type { MingguSekolah, TarikhPeperiksaan } from './minggu.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'

export type SlotJana = { id: string; hari: number; mula: string; tamat: string; kelas: string; tingkatan: string; murid?: number }

/** Nilai lalai elemen RPH, diambil daripada pilihan dalam template RPH. */
export const lalai = {
  peta: 'الير', aras: 'مڠيڠتي، مماهمي', kbat: 'اڤليكاسي', pentaksiran: 'ڤمرهاتين', pak21: '"Think Pair Share"',
  emk: 'نيلاي مورني', bbm: 'بوكو تيك س', nilai: 'كراجينن', rujukan: 'بوکو تيک س', refleksi: '',
}

/**
 * RPH yang dijana mengandungi maklumat kelas, tarikh, masa dan elemen lalai sahaja.
 * Kurikulum (SK, SP, objektif, kriteria) tidak diisi automatik untuk mana-mana tingkatan:
 * ia dipilih dalam borang. Pada tarikh peperiksaan (UPSA/UASA), topik ialah nama peperiksaan dan aktiviti
 * diambil daripada senarai "PRIHAL UJIAN DAN PEPERIKSAAN" dalam template. Minggu orientasi dan pengukuhan
 * mengambil topik daripada nota RPT.
 */
export function janaRph(slot: SlotJana, minggu: MingguSekolah, tarikh: string, tempat: string, hadir?: number, peperiksaan?: TarikhPeperiksaan): Rph {
  const r = kosong()
  Object.assign(r, {
    tarikh, minggu: String(minggu.minggu), tingkatan: slot.tingkatan, kelas: slot.kelas, mula: slot.mula, tamat: slot.tamat,
    kehadiran: slot.murid ? `${hadir ?? slot.murid} \\ ${slot.murid}` : '', tempat,
    peta: lalai.peta, aras: lalai.aras, kbat: lalai.kbat, pentaksiran: lalai.pentaksiran, pak21: lalai.pak21,
    emk: lalai.emk, bbm: lalai.bbm, nilai: lalai.nilai, rujukan: lalai.rujukan,
  })
  r.slotId = slot.id
  if (peperiksaan) {
    r.tajuk = peperiksaan.nama
    r.aktiviti = pilihanTemplat.aktiviti.filter(l => l.includes('مڠاوس')).join('\n')
  } else if ((minggu.jenis === 'orientasi' || minggu.jenis === 'pengukuhan') && minggu.nota) {
    r.tajuk = minggu.nota.split('\n')[0]
    r.aktiviti = minggu.nota.split('\n').slice(1).join(' ')
  }
  r.status = bolehLengkap(r, !!peperiksaan || minggu.jenis === 'orientasi') ? 'Lengkap' : 'Draf'
  return r
}
