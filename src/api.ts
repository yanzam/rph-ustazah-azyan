import type { Operasi } from './operasi.ts'
import type { DriveRph, Rph } from './rph.ts'
import type { Dskp } from './kurikulum.ts'

export type Balasan = {
  versi?: string; autoPdf?: boolean; operasi?: Operasi; diimport?: number; dilangkau?: number; rekod?: Rph[]; dskp?: Dskp[]
  token?: string; error?: string; code?: string; nama?: string; id?: string; status?: string; url?: string
  pautan?: string; drive?: Partial<DriveRph> & { url: string }
  kunci?: string; rahsia?: string; aktif?: boolean; jenis?: { harian: boolean; jumaat: boolean; kelas: boolean }
  ai?: import('./ai.ts').HasilAi; model?: string; kiraan?: number; had?: number
}
export type Akses = (action: string, payload?: Record<string, unknown>) => Promise<Balasan>

export async function request(action: string, payload: Record<string, unknown>): Promise<Balasan> {
  const url = import.meta.env.VITE_API_URL
  if (!url) {
    if (import.meta.env.DEV) return (await import('./mockApi.ts')).mockRequest(action, payload)
    throw new Error('Alamat backend belum dikonfigurasi.')
  }
  const response = await fetch(url, { method: 'POST', body: JSON.stringify({ action, ...payload }) })
  if (!response.ok) throw new Error('Sambungan backend gagal.')
  const result = await response.json() as Balasan
  if (result.error) throw Object.assign(new Error(result.error), { code: result.code })
  return result
}
export const sesiTamat = (cause: unknown) => cause instanceof Error && 'code' in cause && cause.code === 'SESI_TAMAT'
