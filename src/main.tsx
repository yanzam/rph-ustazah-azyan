import { useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Eye, EyeOff, LogOut } from 'lucide-react'
import './style.css'
import type { Operasi } from './operasi'
import { ModulRph, type Rph } from './ModulRph'

type Reply = { versi?: string; autoPdf?: boolean; operasi?: Operasi; diimport?: number; dilangkau?: number; rekod?: Rph[]; token?: string; error?: string; code?: string; nama?: string; id?: string; status?: string }
async function request(action: string, payload: Record<string, unknown>): Promise<Reply> {
  const url = import.meta.env.VITE_API_URL
  if (!url) throw new Error('Alamat backend belum dikonfigurasi.')
  const response = await fetch(url, { method: 'POST', body: JSON.stringify({ action, ...payload }) })
  if (!response.ok) throw new Error('Sambungan backend gagal.')
  const result = await response.json() as Reply
  if (result.error) throw Object.assign(new Error(result.error), { code: result.code })
  return result
}

function App() {
  const [pin, setPin] = useState('')
  const [visible, setVisible] = useState(false)
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pautan, setPautan] = useState('')
  const [drive, setDrive] = useState<Reply>({ status: 'Belum disemak' })

  async function urusDrive(action: string) {
    setBusy(true)
    setError('')
    try {
      const result = await request(action, { token, pautan: action === 'drive.status' ? '' : pautan })
      setDrive(action === 'drive.putus' ? { status: 'Belum disambungkan' } : result)
      if (action === 'drive.putus') setPautan('')
    } catch (cause) {
      if (cause instanceof Error && 'code' in cause && cause.code === 'SESI_TAMAT') setToken('')
      setError(cause instanceof Error ? cause.message : 'Sambungan Google Drive gagal.')
    } finally {
      setBusy(false)
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await request('masuk', { pin })
      if (!result.token) throw new Error('Sesi tidak dapat dimulakan.')
      setToken(result.token)
      setPin('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akses gagal.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setBusy(true)
    setError('')
    try {
      await request('keluar', { token })
      setToken('')
    } catch (cause) {
      if (cause instanceof Error && 'code' in cause && cause.code === 'SESI_TAMAT') setToken('')
      setError(cause instanceof Error ? cause.message : 'Log keluar gagal.')
    } finally {
      setBusy(false)
    }
  }

  return <main>
    <section className={token ? "panel workspace" : "panel"}>
      <header className="brand"><div className="logo"><BookOpen aria-hidden="true" /><span aria-hidden="true">☾</span></div><div>
      <h1>RPH USTAZAH AZYAN</h1>
      <p className="subject">PENDIDIKAN ISLAM</p>
      </div></header>
      {token ? <>
        <h2 className="greeting">Assalamualaikum, Ustazah <span aria-hidden="true">🌷</span></h2>
        <ModulRph akses={async (action, payload) => { try { return await request(action, { ...payload, token }) } catch (cause) { if (cause instanceof Error && 'code' in cause && cause.code === 'SESI_TAMAT') { setToken(''); setError(cause.message) } throw cause } }} />
        <details className="drive"><summary><span className="drive-symbol" aria-hidden="true">△</span><span><strong>Google Drive</strong><small>{drive.status}</small></span><span className="drive-settings">Urus sambungan</span></summary><section aria-labelledby="tajuk-drive">
          <h2 id="tajuk-drive">Lokasi Penyimpanan RPH</h2>
          <label htmlFor="pautan-drive">Pautan folder Google Drive</label>
          <div className="input"><input id="pautan-drive" type="url" value={pautan} onChange={event => setPautan(event.target.value)} /></div>
          <p role="status">{drive.status}{drive.nama && ' · ' + drive.nama}</p>
          {drive.id && <p>ID folder {drive.id}</p>}
          <div className="actions">
            <button disabled={busy} onClick={() => urusDrive('drive.status')}>Semak lokasi</button>
            <button disabled={busy} onClick={() => urusDrive('drive.uji')}>Uji sambungan</button>
            <button disabled={busy || !pautan.trim()} onClick={() => urusDrive('drive.simpan')}>Simpan pautan</button>
            <button disabled={busy} onClick={() => urusDrive('drive.putus')}>Putuskan sambungan</button>
          </div>
        </section></details>
        <button disabled={busy} onClick={logout}><LogOut size={18} /> Log keluar</button>
      </> : <>
        <h2>Selamat Datang ke Ruang Pengurusan RPH</h2>
        <form onSubmit={login}>
          <label htmlFor="pin">PIN enam digit</label>
          <div className="input">
            <input id="pin" type={visible ? 'text' : 'password'} inputMode="numeric" autoComplete="current-password" pattern="[0-9]{6}" maxLength={6} required value={pin} onChange={event => setPin(event.target.value.replace(/[^0-9]/g, ''))} />
            <button type="button" className="toggle" onClick={() => setVisible(!visible)} aria-label={visible ? 'Sembunyikan PIN' : 'Tunjukkan PIN'}>{visible ? <EyeOff /> : <Eye />}</button>
          </div>
          <button disabled={busy}>{busy ? 'Menyemak...' : 'MASUK'}</button>
        </form>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(error => {
    console.error('Pendaftaran aplikasi gagal.', error)
  })
}
