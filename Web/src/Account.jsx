import React, { useState, useEffect } from 'react'
import {
  AppleLogo,
  Radio,
  EnvelopeSimple,
  Microphone,
  Bell,
  LockKey,
  CheckCircle,
  BellSlash,
  MicrophoneSlash
} from '@phosphor-icons/react'
import { useApp, t, Header, Button, Avatar, bridge, photo, native, asset } from './common'
export default function Account() {
  const { page, go, back, reset, state, execute, login, params, home } = useApp()
  const user = state?.user
  const [agree, consent] = useState(!!params.consent)
  const [email, setEmail] = useState(params.email || '')
  const [code, setCode] = useState('')
  const [error, fail] = useState('')
  const [counter, tick] = useState(30)
  const [name, setName] = useState(user?.name || '')
  const [avatar, setAvatar] = useState(user?.avatar || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [denied, deny] = useState(false)
  const mode = page === 'verify' ? params.mode : page
  const signup = mode === 'signup'
  const recover = mode === 'recover'
  useEffect(() => {
    if (page !== 'verify' || counter <= 0) return
    const timer = setTimeout(() => tick(counter - 1), 1000)
    return () => clearTimeout(timer)
  }, [counter])
  const legal = (
    <div className="consent">
      <label className="tapCheck">
        <input
          type="checkbox"
          aria-label={t('Setuju', 'Agree')}
          checked={agree}
          onChange={(e) => consent(e.target.checked)}
        />
      </label>
      <div>
        {t('Saya telah membaca dan menyetujui ', 'I have read and agree to the ')}
        <button onClick={() => go('177')}>{t('Perjanjian Pengguna', 'User Agreement')}</button>{' '}
        {t('dan', 'and')}{' '}
        <button onClick={() => go('178')}>{t('Kebijakan Privasi', 'Privacy Policy')}</button>.
      </div>
    </div>
  )
  if (page === 'pending')
    return (
      <>
        <Header>{t('Gabung kanal', 'Join a channel')}</Header>
        <main>
          <label>
            {t('Kode undangan', 'Invite code')}
            <input value={params.code} readOnly />
          </label>
          <article className="panel">
            <Button onClick={() => go('options')}>
              {t('Masuk untuk bergabung', 'Log in to join')}
            </Button>
          </article>
        </main>
      </>
    )
  if (page === 'welcome' || page === 'options')
    return (
      <main className={page === 'welcome' ? 'welcome' : 'methods'}>
        {page === 'welcome' ? (
          <>
            <i>Bemi</i>
            <img src={asset('/images/welcome-channel.svg')} alt="" />
            <h1>{t('Temanmu, hanya sekali tekan.', 'Your friends. Just a press away.')}</h1>
          </>
        ) : (
          <>
            <Header>{t('Masuk', 'Log in')}</Header>
            <div className="mark">
              <Radio weight="fill" size={50} />
            </div>
            <h1>{t('Selamat datang kembali.', 'Welcome back.')}</h1>
          </>
        )}
        <Button
          className="dark"
          disabled={!agree}
          onClick={() =>
            execute(async (api) => {
              const { nonce } = await api('nonce', { consent: true })
              const identity = await bridge('apple', { nonce })
              await login(await api('apple', { nonce, identity, consent: true }))
            })
          }
        >
          <AppleLogo size={23} weight="fill" />
          {t('Lanjutkan dengan Apple', 'Continue with Apple')}
        </Button>
        <Button disabled={!agree} onClick={() => go('login', { consent: true })}>
          <EnvelopeSimple size={23} />
          {t('Masuk dengan email', 'Email login')}
        </Button>
        {legal}
        <button className="link" onClick={() => go('signup', { consent: agree })}>
          {t('Daftar', 'Sign up')}
        </button>
      </main>
    )
  if (['login', 'signup', 'recover', 'verify'].includes(page)) {
    const send = () =>
      execute(async (api) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
          return fail(t('Masukkan email yang valid.', 'Enter a valid email address.'))
        await api('code', { email, mode, consent: agree })
        if (page === 'verify') {
          tick(30)
          setCode('')
          return
        }
        go('verify', { email, mode, consent: true })
      })
    if (page === 'verify')
      return (
        <>
          <Header>{t('Verifikasi email', 'Verify email')}</Header>
          <main>
            <div className="mark">
              <LockKey size={34} weight="bold" />
            </div>
            <h1>{t('Cek email kamu.', 'Check your email.')}</h1>
            <p>{t('Masukkan kode enam digit.', 'Enter the six-digit code.')}</p>
            <label>
              {t('Kode verifikasi', 'Verification code')}
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            </label>
            <small>{t('Kode berlaku selama 5 menit.', 'Code expires in 5 minutes.')}</small>
            <Button
              disabled={code.length !== 6}
              onClick={() =>
                execute(async (api) =>
                  login(await api('verify', { email, mode, code, consent: agree }), recover)
                )
              }
            >
              {t('Verifikasi', 'Verify')}
            </Button>
            <button className="link" disabled={counter > 0} onClick={send}>
              {t('Kirim ulang', 'Resend')} {counter > 0 && counter + 's'}
            </button>
          </main>
        </>
      )
    return (
      <>
        <Header>
          {signup
            ? t('Daftar', 'Sign up')
            : recover
              ? t('Pulihkan akun', 'Recover account')
              : t('Masuk email', 'Email login')}
        </Header>
        <main>
          <div className="mark">
            <Radio weight="fill" size={50} />
          </div>
          <h1>
            {signup
              ? t('Buat akunmu.', 'Create your account.')
              : recover
                ? t('Kembali ke temanmu.', 'Get back to your people.')
                : t('Masuk dengan email.', 'Log in with email.')}
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
            noValidate
          >
            <label>
              {t('Alamat email', 'Email address')}
              <input
                value={email}
                type="email"
                autoCapitalize="none"
                placeholder="you@example.com"
                onChange={(e) => {
                  setEmail(e.target.value)
                  fail('')
                }}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            {legal}
            <Button type="submit" disabled={!agree || !email.trim()}>
              {signup ? t('Buat akun', 'Create account') : t('Lanjutkan', 'Continue')}
            </Button>
          </form>
          {mode === 'login' && (
            <button className="link" onClick={() => go('recover', { consent: agree })}>
              {t('Pulihkan akun', 'Recover account')}
            </button>
          )}
          <div className="switchAccount">
            {signup
              ? t('Sudah punya akun?', 'Already have an account?')
              : t('Baru di Bemi?', 'New to Bemi?')}{' '}
            <button
              className="link"
              onClick={() => go(signup ? 'options' : 'signup', { consent: agree })}
            >
              {signup ? t('Masuk', 'Log in') : t('Daftar', 'Sign up')}
            </button>
          </div>
        </main>
      </>
    )
  }
  if (page === 'recovered')
    return (
      <main className="center">
        <div className="successMark">
          <CheckCircle size={64} weight="fill" />
        </div>
        <h1>{t('Akun dipulihkan', 'Account recovered')}</h1>
        <Button onClick={home}>{t('Lanjutkan', 'Continue')}</Button>
      </main>
    )
  if (page === 'rules')
    return (
      <>
        <Header>{t('Aturan komunitas', 'Community rules')}</Header>
        <main>
          <article className="panel">
            <div className="rule-art" aria-hidden="true">
              <img src={asset('/rules/SignalHalo.svg')} alt="" />
              <img src={asset('/rules/YellowAccent.svg')} alt="" />
              <span>
                <img src={asset('/rules/Frame.svg')} alt="" />
              </span>
              <span>
                <img src={asset('/rules/Waveform.svg')} alt="" />
              </span>
              <img src={asset('/rules/LilacAccent.svg')} alt="" />
            </div>
            <h1>{t('Tetap ramah.', 'Keep it kind.')}</h1>
            {t(
              'Aturan untuk obrolan dan kanal yang aman.',
              'A few rules for safer channels and chats.'
            )}
          </article>
          <div className="grid rules">
            {[
              [
                'Heart',
                t('Hormati semua', 'Respect everyone'),
                t(
                  'Dilarang melecehkan, membenci, atau mengancam.',
                  'No harassment, hate speech, or threats.'
                )
              ],
              [
                'LockKey',
                t('Jaga privasi', 'Protect privacy'),
                t(
                  'Minta izin sebelum merekam atau berbagi info.',
                  'Ask before recording or sharing private info.'
                )
              ],
              [
                'Prohibit',
                t('Jaga keamanan', 'Keep it safe'),
                t('Dilarang menipu, spam, atau menyamar.', 'No scams, spam, or impersonation.')
              ],
              [
                'Flag',
                t('Laporkan', 'Speak up'),
                t('Laporkan atau blokir pelaku kapan saja.', 'Report abuse or block someone anytime.')
              ]
            ].map(([Icon, title, text]) => (
              <section key={title}>
                <span>
                  <img src={asset('/rules/' + Icon + '.svg')} alt="" />
                </span>
                <h3>{title}</h3>
                {text}
              </section>
            ))}
          </div>
          <Button
            onClick={() =>
              execute(async (api) => {
                await api('agree', { version: state.version })
                reset(user.name ? 'home' : 'setup')
              })
            }
          >
            {t('Setuju', 'Agree')}
          </Button>
        </main>
      </>
    )
  if (page === 'setup' || page === 'edit')
    return (
      <>
        <Header>{t('Profil kamu', 'Your profile')}</Header>
        <main>
          <label className="picker">
            <Avatar user={{ avatar, name }} />
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files[0]
                if (file) execute(async () => setAvatar(await photo(file, 360)))
              }}
            />
          </label>
          <label>
            {t('Nama kamu', 'Your name')}
            <input
              value={name}
              maxLength={26}
              placeholder={t('Masukkan nama', 'Enter your name')}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <small>{name.length}/26</small>
          {page === 'edit' && (
            <textarea
              value={bio}
              maxLength={120}
              placeholder="Bio"
              onChange={(e) => setBio(e.target.value)}
            />
          )}
          <Button
            disabled={name.trim().length < 2}
            onClick={() =>
              execute(async (api) => {
                await api('profile', { name, bio, avatar })
                if (page === 'edit') back()
                else reset('microphone')
              })
            }
          >
            {page === 'edit' ? t('Simpan', 'Save') : t('Lanjutkan', 'Continue')}
          </Button>
        </main>
      </>
    )
  const mic = page === 'microphone'
  const next = () => (mic ? reset('notifications') : home())
  return (
    <main className="permission">
      <h1>
        {mic
          ? t('Biarkan suaramu terdengar', 'Make yourself heard')
          : t('Tetap terhubung', 'Stay connected')}
      </h1>
      <div className={'permissionArt' + (denied ? ' denied' : '')}>
        {mic ? denied ? <MicrophoneSlash /> : <Microphone /> : denied ? <BellSlash /> : <Bell />}
      </div>
      {!mic && (
        <p>
          {t(
            'Ketahui saat teman mengundangmu ke kanal.',
            'Find out when friends invite you to a channel.'
          )}
        </p>
      )}
      {mic && (
        <p>
          {t(
            'Tahan untuk bicara. Lepaskan untuk berhenti. Kamu bisa mendengarkan tanpa mikrofon.',
            'Hold to talk. Release to stop. You can still listen without microphone access.'
          )}
        </p>
      )}
      {denied && (
        <div className="row">
          {t('Pengaturan iPhone › Aplikasi › Bemi', 'iPhone Settings › Apps › Bemi')}
        </div>
      )}
      <Button
        onClick={() =>
          execute(async () => {
            if (denied) return bridge('settings')
            try {
              if (native) {
                if (!(await bridge(page))) return deny(true)
              } else if (mic)
                (await navigator.mediaDevices.getUserMedia({ audio: true }))
                  .getTracks()
                  .forEach((track) => track.stop())
              else if ((await Notification.requestPermission()) !== 'granted') return deny(true)
              next()
            } catch {
              deny(true)
            }
          })
        }
      >
        {denied
          ? t('Buka pengaturan', 'Open settings')
          : mic
            ? t('Aktifkan mikrofon', 'Enable microphone')
            : t('Izinkan notifikasi', 'Enable notifications')}
      </Button>
      <button className="link" onClick={next}>
        {t('Nanti', 'Not now')}
      </button>
    </main>
  )
}
