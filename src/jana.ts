import { kosong, bolehLengkap, type Rph } from './rph.ts'
import { tarikhCutiSemua, type MingguSekolah, type TarikhPeperiksaan } from './minggu.ts'
import { pilihanTemplat } from './pilihanTemplat.ts'
import { elemenSesuai } from './elemenRph.ts'

export type SlotJana = { id: string; hari: number; mula: string; tamat: string; kelas: string; tingkatan: string; murid?: number }

/**
 * Jana RPH tanpa AI. Maklumat kelas, tarikh dan masa daripada jadual; kurikulum (bidang, topik, SK, SP, objektif,
 * kriteria, aktiviti) daripada RPT bagi slot ini (jika diberi); elemen RPH dipilih mengikut kurikulum dan aktiviti
 * (elemenSesuai) daripada pilihan templat. Pada tarikh peperiksaan (UPSA/UASA), topik ialah nama peperiksaan dan aktiviti
 * diambil daripada senarai "PRIHAL UJIAN DAN PEPERIKSAAN" dalam template. Minggu orientasi dan pengukuhan
 * mengambil topik daripada nota RPT. isi = false: rangka sahaja (elemen kosong, untuk borang sebelum dijana).
 */
export function janaRph(slot: SlotJana, minggu: MingguSekolah, tarikh: string, tempat: string, hadir?: number, peperiksaan?: TarikhPeperiksaan, kurikulum?: Partial<Rph>, isi = true, program?: { nama: string }): Rph {
  const r = kosong()
  Object.assign(r, {
    tarikh, minggu: String(minggu.minggu), tingkatan: slot.tingkatan, kelas: slot.kelas, mula: slot.mula, tamat: slot.tamat,
    kehadiran: slot.murid ? `${hadir ?? slot.murid} \\ ${slot.murid}` : '', tempat,
  })
  r.slotId = slot.id
  if (!isi) return r
  // Hari tanpa PdP (hari cuti, minggu orientasi, peperiksaan, program sekolah): elemen RPH dikosongkan dan tidak wajib.
  const cuti = minggu.jenis === 'cuti' || tarikhCutiSemua(minggu).includes(tarikh)
  const tanpaPdp = cuti || !!peperiksaan || minggu.jenis === 'orientasi' || !!program
  if (cuti) {
    r.tajuk = 'CUTI'
  } else if (program && !peperiksaan) {
    r.tajuk = program.nama
    r.aktiviti = program.nama
  } else if (peperiksaan) {
    r.tajuk = peperiksaan.nama
    r.aktiviti = pilihanTemplat.aktiviti.filter(l => l.includes('مڠاوس')).join('\n')
  } else if ((minggu.jenis === 'orientasi' || minggu.jenis === 'pengukuhan') && minggu.nota && !kurikulum?.sp) {
    r.tajuk = minggu.nota.split('\n')[0]
    r.aktiviti = minggu.nota.split('\n').slice(1).join(' ')
  } else if (kurikulum && !cuti) Object.assign(r, kurikulum)
  if (!tanpaPdp) Object.assign(r, elemenSesuai(r, minggu.minggu))
  r.status = bolehLengkap(r, tanpaPdp) ? 'Lengkap' : 'Draf'
  return r
}
