export type Slot = {
  id: string
  hari: number
  kelas: string
  mula: string
  tamat: string
}

export type HariTakwim = {
  tarikh: string
  minggu: number
  sekolah: boolean
}

export type RekodRingkas = {
  tarikh: string
  slotId?: string
  status: 'Draf' | 'Belum lengkap' | 'Lengkap'
}

const clockPattern = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/

export function tempoh(mula: string, tamat: string): number | null {
  if (!clockPattern.test(mula) || !clockPattern.test(tamat) || mula >= tamat) return null
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  return toMinutes(tamat) - toMinutes(mula)
}

export function bertindih(cadangan: Slot, jadual: Slot[]): Slot[] {
  if (tempoh(cadangan.mula, cadangan.tamat) === null) return []
  return jadual.filter(slot =>
    slot.id !== cadangan.id && slot.hari === cadangan.hari &&
    slot.mula < cadangan.tamat && cadangan.mula < slot.tamat
  )
}

export function slotPadaTarikh<T extends Slot>(tarikh: string, jadual: T[]): T[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) return []
  const date = new Date(tarikh + 'T00:00:00Z')
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== tarikh) return []
  return jadual.filter(slot => slot.hari === date.getUTCDay())
    .sort((a, b) => a.mula.localeCompare(b.mula))
}

export function belumLengkap(
  tarikh: string,
  jadual: Slot[],
  takwim: HariTakwim[],
  rekod: RekodRingkas[],
): Slot[] {
  if (!takwim.some(hari => hari.tarikh === tarikh && hari.sekolah)) return []
  const lengkap = new Set(rekod.filter(item =>
    item.tarikh === tarikh && item.status === 'Lengkap'
  ).map(item => item.slotId))
  return slotPadaTarikh(tarikh, jadual).filter(slot => !lengkap.has(slot.id))
}
