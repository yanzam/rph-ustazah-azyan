import { useCallback, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Eye, EyeOff } from 'lucide-react'
import './style.css'
import gambarUstazah from './aset-rph/ustazah-azyan.webp'
import { request, sesiTamat } from './api.ts'
import { Ruang } from './Ruang.tsx'

const KUNCI_SESI = 'rph-sesi'

function App() {
  const [pin, setPin] = useState('')
  const [visible, setVisible] = useState(false)
  const [token, setToken] = useState(() => sessionStorage.getItem(KUNCI_SESI) ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const tetapToken = (nilai: string) => {
    setToken(nilai)
    if (nilai) sessionStorage.setItem(KUNCI_SESI, nilai)
    else sessionStorage.removeItem(KUNCI_SESI)
  }

  const akses = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    try { return await request(action, { ...payload, token }) }
    catch (cause) {
      if (sesiTamat(cause)) { tetapToken(''); setError(cause instanceof Error ? cause.message : 'Sesi tamat.') }
      throw cause
    }
  }, [token])

  async function login(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await request('masuk', { pin })
      if (!result.token) throw new Error('Sesi tidak dapat dimulakan.')
      tetapToken(result.token)
      setPin('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akses gagal.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    try { await request('keluar', { token }) } catch { /* sesi mungkin sudah tamat */ }
    tetapToken('')
  }

  if (token) return <Ruang key={token} akses={akses} keluar={logout} />

  return <main className="log-masuk">
    <section className="kad-masuk">
      <header className="brand"><img className="logo" src={`${import.meta.env.BASE_URL}logo-rph.webp`} width={96} height={96} alt="" /><div>
        <h1>RPH USTAZAH AZYAN</h1>
        <p className="subject">PENDIDIKAN ISLAM</p>
      </div></header>
      <img className="ilustrasi-masuk" src={gambarUstazah} alt="" width={460} height={717} decoding="async" fetchPriority="high" />
      <p className="ucapan">Assalamualaikum,<span>Ustazah Comel</span></p>
      <form onSubmit={login}>
        <label htmlFor="pin">PIN enam digit</label>
        <div className="input">
          <input id="pin" type={visible ? 'text' : 'password'} inputMode="numeric" autoComplete="current-password" pattern="[0-9]{6}" maxLength={6} required value={pin} onChange={event => setPin(event.target.value.replace(/[^0-9]/g, ''))} />
          <button type="button" className="toggle" onClick={() => setVisible(!visible)} aria-label={visible ? 'Sembunyikan PIN' : 'Tunjukkan PIN'}>{visible ? <EyeOff /> : <Eye />}</button>
        </div>
        <button className="utama-btn penuh" disabled={busy}>{busy ? 'Menyemak...' : 'MASUK'}</button>
      </form>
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
