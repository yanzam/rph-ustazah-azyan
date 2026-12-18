import { isiDaripadaSp } from './kurikulum.ts'
import { kosong, bolehLengkap, type Rph } from './rph.ts'
import type { MingguSekolah } from './minggu.ts'
import type { SpRpt } from './rpt2027.ts'

export type SlotJana = { id: string; hari: number; mula: string; tamat: string; kelas: string; tingkatan: string; murid?: number }

/** Nilai lalai diambil daripada pilihan dalam template RPH. */
export const lalai = {
  aktiviti: [
    '- ݢورو برتاڽاكن موريد تنتڠ تاجوق ڤمبلاجرن يڠ لڤس',
    '- سسي ڤربينچڠن ݢورو برسام موريد',
    '- كسيمڤولن دان اولسن كسلوروهن اوليه ݢورو',
  ],
  aktivitiQuran: [
    '- باچاءن چونتوه اوليه ݢورو دان دايكوتي اوليه باچاءن موريد',
    '- موريد مڽبوت\\ممباچ براماي2 سچارا سرنتق',
    '- ݢورو ممينتا سؤرڠ موريد ممباچاكن اية اية حفظن',
  ],
  peta: 'الير', aras: 'مڠيڠتي، مماهمي', kbat: 'اڤليكاسي', pentaksiran: 'ڤمرهاتين', pak21: '"Think Pair Share"',
  emk: 'نيلاي مورني', bbm: 'بوكو تيك س', nilai: 'كراجينن', rujukan: 'بوکو تيک س', refleksi: '',
}

export function janaRph(slot: SlotJana, minggu: MingguSekolah, tarikh: string, sp: SpRpt[], tempat: string, hadir?: number): Rph {
  const r = kosong()
  Object.assign(r, {
    tarikh, minggu: String(minggu.minggu), tingkatan: slot.tingkatan, kelas: slot.kelas, mula: slot.mula, tamat: slot.tamat,
    kehadiran: slot.murid ? `${hadir ?? slot.murid} \\ ${slot.murid}` : '', tempat,
    peta: lalai.peta, aras: lalai.aras, kbat: lalai.kbat, pentaksiran: lalai.pentaksiran, pak21: lalai.pak21,
    emk: lalai.emk, bbm: lalai.bbm, nilai: lalai.nilai, rujukan: lalai.rujukan,
  })
  r.slotId = slot.id
  if (sp.length) {
    Object.assign(r, isiDaripadaSp(sp))
    r.aktiviti = (sp.some(item => item.bidangKod === '1.0') ? lalai.aktivitiQuran : lalai.aktiviti).join('\n')
  } else if (minggu.nota) {
    r.tajuk = minggu.nota.split('\n')[0]
    r.aktiviti = minggu.nota.split('\n').slice(1).join(' ')
  }
  r.status = bolehLengkap(r) ? 'Lengkap' : 'Draf'
  return r
}
