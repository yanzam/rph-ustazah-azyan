import type { Akses } from './api.ts'
import { hariSekolahSetahun } from './minggu.ts'

export type JenisNoti = { harian: boolean; jumaat: boolean; kelas: boolean }
export const jenisLalai: JenisNoti = { harian: true, jumaat: true, kelas: true }

export function sokongPush(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}
/** iPhone/iPad: push hanya berfungsi bila dibuka dari ikon Skrin Utama. */
export function perluSkrinUtama(): boolean {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  return ios && !standalone
}
function kunciBytes(b64: string): Uint8Array {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - b64.length % 4) % 4))
  return Uint8Array.from(s, c => c.charCodeAt(0))
}
async function pendaftaran(): Promise<ServiceWorkerRegistration> {
  const sedia = await navigator.serviceWorker.getRegistration()
  if (!sedia) throw new Error('Aplikasi belum dipasang sepenuhnya. Muat semula halaman dan cuba lagi.')
  return navigator.serviceWorker.ready
}
export async function langgananSemasa(): Promise<PushSubscription | null> {
  if (!sokongPush()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}
async function simpanKonfig(id: string, rahsia: string) {
  const api = import.meta.env.VITE_API_URL as string | undefined
  if (!api) return
  const cache = await caches.open('rph-noti')
  await cache.put('./noti-konfig', new Response(JSON.stringify({ api, id, rahsia }), { headers: { 'Content-Type': 'application/json' } }))
}
export async function aktifkan(akses: Akses, jenis: JenisNoti): Promise<JenisNoti> {
  if (!sokongPush()) throw new Error('Pelayar ini tidak menyokong notifikasi push.')
  if (perluSkrinUtama()) throw new Error('Di iPhone, tambah laman ke Skrin Utama dahulu, kemudian buka dari ikon RPH.')
  const izin = await Notification.requestPermission()
  if (izin !== 'granted') throw new Error('Kebenaran notifikasi tidak diberikan. Benarkan dalam tetapan peranti.')
  const reg = await pendaftaran()
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    const { kunci } = await akses('noti.kunci')
    if (!kunci) throw new Error('Kunci notifikasi tidak diterima.')
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunciBytes(kunci) as BufferSource })
  }
  const json = sub.toJSON()
  const hasil = await akses('noti.langgan', { endpoint: json.endpoint, kunci: json.keys, jenis, hariSekolah: hariSekolahSetahun() })
  if (hasil.id && hasil.rahsia) await simpanKonfig(hasil.id, hasil.rahsia)
  return hasil.jenis ?? jenis
}
export async function matikan(akses: Akses) {
  const sub = await langgananSemasa()
  if (!sub) return
  await akses('noti.henti', { endpoint: sub.endpoint }).catch(() => undefined)
  await sub.unsubscribe()
  await caches.delete('rph-noti')
}

/** Selaraskan hari sekolah langganan yang sudah aktif tanpa meminta izin atau menghidupkan notifikasi baharu. */
export async function selarasHariSekolah(akses: Akses) {
  const sub = await langgananSemasa()
  if (!sub) return
  const status = await akses('noti.status', { endpoint: sub.endpoint })
  if (!status.aktif) return
  const json = sub.toJSON()
  const hasil = await akses('noti.langgan', { endpoint: json.endpoint, kunci: json.keys, jenis: status.jenis, hariSekolah: hariSekolahSetahun() })
  if (hasil.id && hasil.rahsia) await simpanKonfig(hasil.id, hasil.rahsia)
}
