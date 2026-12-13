import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ArrowRight, Eye, EyeOff, LoaderCircle, Scale } from 'lucide-react'
import { useApp } from '../ui'
import { supabase } from '../lib/supabase'
import { signInWithGoogle } from '../lib/firebase'

function GoogleIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  )
}

export default function Login() {
  const { authed, isAuthReady } = useApp()
  const { state } = useLocation()
  const [register, setRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState<'google' | 'email' | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  if (authed) {
    const from = state?.from
    return <Navigate replace to={typeof from === 'string' && /^\/(?![\\/])/.test(from) ? from : '/'} />
  }

  function switchMode() {
    setRegister(!register)
    setMessage('')
    setError('')
    setPassword('')
    setVisible(false)
  }

  async function login(method: 'google' | 'email') {
    if (busy || !isAuthReady) return
    setBusy(method)
    setError('')
    setMessage('')
    try {
      if (method === 'google') {
        await signInWithGoogle()
      } else if (supabase) {
        const credentials = { email: email.trim(), password }
        if (register) {
          const { data, error } = await supabase.auth.signUp({
            ...credentials, options: { data: { full_name: name.trim() } },
          })
          if (error) throw error
          if (!data.session) {
            switchMode()
            setMessage('Check your inbox to confirm your email, then sign in.')
          }
        } else {
          const { error } = await supabase.auth.signInWithPassword(credentials)
          if (error) throw error
        }
      }
    } catch (cause) {
      if (method === 'google') {
        const code = (cause as { code?: string }).code
        setError(code === 'auth/popup-blocked' ? 'Allow pop-ups for this site, then try again.'
          : code === 'auth/popup-closed-by-user' ? 'Google sign-in was cancelled.'
          : 'Google sign-in failed. Check your connection and try again.')
      } else {
        setError(cause instanceof Error ? cause.message : 'Unable to sign in. Please try again.')
      }
    } finally {
      setBusy(null)
    }
  }

  const disabled = !!busy || !isAuthReady
  const field = 'mt-2 block h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-base font-medium focus:border-black sm:text-sm'
  return (
    <main className="grid min-h-dvh place-items-center p-4 sm:p-8">
      <section className="grid w-full max-w-[940px] overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-xl shadow-black/5 md:grid-cols-[0.95fr_1.05fr]">
        <div className="relative isolate flex flex-col overflow-hidden bg-[#17191e] p-6 text-white md:min-h-[560px] md:p-10">
          <div className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
            <Scale className="size-7 text-accent" /> Mercy
          </div>
          <div className="mt-12 hidden md:block">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff9f91]">Court workspace</div>
            <p className="mt-4 max-w-xs text-3xl font-bold leading-tight tracking-tight">Case files, hearings and judgments in one place.</p>
          </div>
          <svg viewBox="0 0 420 300" aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 hidden w-full md:block">
            <circle cx="304" cy="145" r="82" fill="#ff7866"/>
            <g stroke="#efebde" strokeWidth="1.4" fill="#17191e" strokeLinejoin="round">
              <path d="M-28 135 146 50l174 85v13H-28z"/><path d="M0 129 146 60l146 69z"/>
              <circle cx="146" cy="101" r="13"/><path d="M-10 148h321v14H-10z"/>
              {[0, 53, 106, 159, 212, 265].map(x => <g key={x} transform={`translate(${x} 162)`}>
                <path d="M-4 0h37v7H-4zM2 7h25l2 101H0zM-5 108h39v9H-5zM8 12v90m7-90v90m7-90v90"/>
              </g>)}
              <path d="M-20 279h341v9H-20zM-20 288h360v9H-20zM-20 297h380v9H-20z"/>
            </g>
          </svg>
        </div>
        <div className="my-auto p-6 sm:p-10 lg:p-14">
          <h1 className="text-2xl font-extrabold tracking-tight">{register ? 'Create an account' : 'Sign in to Mercy'}</h1>
          <p className="mt-2 text-sm text-zinc-600">Use your court email account to continue.</p>
          <button type="button" disabled={disabled} onClick={() => login('google')}
            className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-black/15 font-bold hover:bg-zinc-50 disabled:opacity-60">
            {busy === 'google' ? <LoaderCircle className="size-5 animate-spin"/> : <GoogleIcon className="size-5" />}
            Continue with Google
          </button>
          {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          {supabase && <>
            <div className="my-5 flex items-center gap-3 text-xs text-zinc-500"><hr className="flex-1 border-zinc-200"/>or<hr className="flex-1 border-zinc-200"/></div>
            <form className="space-y-4 text-sm font-semibold" onSubmit={event => { event.preventDefault(); login('email') }}>
              {register && <label className="block">Full name<input autoComplete="name" required pattern=".*\S.*" value={name} onChange={e => setName(e.target.value)} className={field}/></label>}
              <label className="block">Email address<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className={field}/></label>
              <div>
                <label htmlFor="password">Password</label>
                <div className="relative">
                  <input id="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'}
                    required minLength={register ? 6 : undefined} value={password} onChange={e => setPassword(e.target.value)} className={field + ' pr-12'}/>
                  <button type="button" className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-zinc-600"
                    aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
                    {visible ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}
                  </button>
                </div>
              </div>
              <button disabled={disabled} className="flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-primary font-bold text-white hover:bg-black disabled:opacity-60">
                {register ? 'Create account' : 'Sign in'}{busy === 'email' ? <LoaderCircle className="size-4 animate-spin"/> : <ArrowRight className="size-4"/>}
              </button>
            </form>
            <button type="button" disabled={disabled} onClick={switchMode} className="mx-auto mt-5 block cursor-pointer text-sm font-bold underline underline-offset-4">
              {register ? 'Back to sign in' : 'Create an account'}
            </button>
          </>}
        </div>
      </section>
    </main>
  )
}
