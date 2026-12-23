import type { Rph } from './rph.ts'
import { isiDaripadaSp, kriteriaDaripadaObjektif } from './kurikulum.ts'
import { senaraiMinggu, spMinggu, type MingguSekolah, type TarikhPeperiksaan } from './minggu.ts'
import { barisRptT4, cadanganAktiviti, cadanganAktivitiT1, pelajaranSk, teksSp } from './rptAktiviti.ts'
import type { SpRpt } from './rpt2027.ts'

/** Bahagian ke-i daripada n bahagian senarai (agihan berturutan, sama seperti agihan SP kepada slot kelas). */
export function bahagian<T>(senarai: T[], i: number, n: number): T[] {
  if (!senarai.length) return []
  if (n <= 1 || i < 0 || i >= n) return senarai
  if (senarai.length >= n) return senarai.slice(Math.floor(i * senarai.length / n), Math.floor((i + 1) * senarai.length / n))
  return [senarai[Math.floor(i * senarai.length / n)]]
}

const unik = <T,>(a: T[]) => [...new Set(a)]
const tanpaNombor = (t: string) => t.replace(/^\d+(?:\.\d+)*\s*/, '').trim()

/**
 * Kurikulum (bidang, topik, SK, SP, objektif, kriteria) daripada RPT bagi satu RPH.
 * Tingkatan 1: SP slot ini (agihan SP minggu RPT antara slot kelas), atau semua SP minggu jika tiada.
 * Tingkatan 4: pelajaran RPT minggu ini; SP dibahagikan antara slot kelas yang sama (slot ke-i daripada n).
 * Pulangkan undefined jika RPT tiada SP bagi minggu tersebut (cuti, orientasi, peperiksaan) atau tingkatan lain.
 */
export function kurikulumRpt(tingkatan: string, minggu: MingguSekolah | undefined, pep: TarikhPeperiksaan[], spSlot: SpRpt[] = [], i = 0, n = 1): Partial<Rph> | undefined {
  if (!minggu) return
  if (tingkatan === '1') {
    const sp = spSlot.length ? spSlot : spMinggu(minggu, pep)
    if (!sp.length) return
    // Aktiviti cadangan RPT (templat RPH) bagi SP pertama slot ini.
    return { ...isiDaripadaSp(sp), aktiviti: cadanganAktivitiT1(sp[0], senaraiMinggu.indexOf(minggu)).map(a => a.teks).join('\n') }
  }
  if (tingkatan !== '4') return
  const baris = barisRptT4(pep).find(b => b.w.minggu === minggu.minggu)
  const item = bahagian((baris?.pelajaran ?? []).flatMap(p => p.sp.map(kod => ({ p, t: pelajaranSk(p.sk), sk: p.sk, kod }))), i, n)
  if (!item.length) return
  const objektif: string[] = []
  const sp: string[] = []
  for (const { t, kod } of item) {
    const j = (t?.sp ?? []).findIndex(s => s.startsWith(kod + ' '))
    sp.push(j >= 0 ? t!.sp[j] : (kod + ' ' + teksSp(t, kod)).trim())
    const semua = (t?.objektif ?? []).flatMap(o => o.item)
    const o = (j >= 0 ? semua[j] : undefined) ?? semua.find(x => tanpaNombor(x) === teksSp(t, kod)) ?? teksSp(t, kod)
    if (o) objektif.push(o)
  }
  const obj = unik(objektif)
  return {
    bidang: unik(item.map(x => x.t?.bidang ?? '').filter(Boolean)).join(' / '),
    tajuk: unik(item.map(x => x.t?.topik[0] ?? x.t?.nama ?? '').filter(Boolean)).join(' / '),
    sk: unik(item.flatMap(x => x.t?.sk ?? [x.sk])).join('\n'),
    aktiviti: cadanganAktiviti({ ...item[0].p, sp: item.filter(x => x.p === item[0].p).map(x => x.kod) }, senaraiMinggu.indexOf(minggu), item[0].t).map(a => a.teks).join('\n'),
    sp: unik(sp).join('\n'), objektif: obj.join('\n'), kriteria: obj.map(kriteriaDaripadaObjektif).join('\n'),
  }
}
