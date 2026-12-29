import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Radio, LockKey, UsersThree, Broadcast, Gear, SlidersHorizontal } from '@phosphor-icons/react'
import { Context, t, request, storeKey, bridge, native } from './common'
import { Media } from './media'
import Account from './Account'
import Channels from './Channels'
import Social from './Social'
import Wallet from './Wallet'
import Settings, { themes } from './Settings'
import { Modal } from './common'
import './design.css'
import './style.css'

const media = new Media()
const labels = {
  home: t('Kanal saya', 'My channels'),
  public: t('Publik', 'Public'),
  friends: t('Teman', 'Friends'),
  live: t('Siaran', 'Live')
}
const errors = {
  expired: t('Sesi berakhir. Masuk lagi.', 'Session expired. Log in again.'),
  code: t('Kode salah atau kedaluwarsa.', 'Incorrect or expired code.'),
  missing: t('Akun tidak ditemukan.', 'Account not found.'),
  exists: t('Akun sudah ada.', 'Account already exists.'),
  invite: t('Kode undangan tidak valid.', 'Invalid invite code.'),
  busy: t('Sedang sibuk.', 'Busy.'),
  wait: t('Coba lagi nanti.', 'Try again later.'),
  friends: t('Khusus teman.', 'Friends only.'),
  room: t('Kanal ditutup.', 'Channel closed.'),
  mic: t('Mikrofon tidak tersedia.', 'Microphone unavailable.'),
  play: t('Audio gagal diputar.', 'Playback failed.'),
  coins: t('Koin tidak cukup.', 'Not enough coins.'),
  device: t('Gunakan aplikasi iOS.', 'Use the iOS app.'),
  mail: t('Email tidak terkirim.', 'Email delivery failed.'),
  store: t('Toko tidak tersedia.', 'Store unavailable.'),
  receipt: t('Transaksi belum terverifikasi.', 'Transaction not verified.'),
  full: t('Kanal penuh.', 'Channel full.'),
  offline: t('Terputus.', 'Offline.'),
  invalid: t('Periksa masukan.', 'Check your input.')
}
const tabs = { public: Radio, home: LockKey, friends: UsersThree, live: Broadcast }
const first = { page: 'welcome', params: {} }
function App() {
  const [stack, navigate] = useState([first])
  const { page, params } = stack.at(-1)
  const [state, set] = useState(null)
  const [status, show] = useState(media.status)
  const [busy, loading] = useState(false)
  const [picker, pick] = useState(false)
  const [notice, message] = useState('')
  const [ready, start] = useState(false)
  const timer = useRef()
  const lock = useRef(false)
  const serial = useRef(0)
  const go = (page, params = {}) => navigate((s) => [...s, { page, params }])
  const reset = (page, params = {}) => navigate([{ page, params }])
  const toast = (text) => {
    message(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => message(''), 3500)
  }
  function clear() {
    serial.current++
    sessionStorage.removeItem(storeKey)
    if (native) bridge('session', { value: '' }).catch(() => {})
    media.destroy()
    set(null)
    reset('welcome')
  }
  function error(code) {
    if (code === 'expired') clear()
    toast(errors[code] || t('Gagal. Coba lagi.', 'Something went wrong. Try again.'))
  }
  const home = () => {
    const code = localStorage.getItem('bemi.invite')
    reset('home')
    if (code) {
      go('join', { code })
      localStorage.removeItem('bemi.invite')
    }
  }
  function back() {
    if (page === 'video' && status.call) media.hang()
    if (stack.length > 1) return navigate((s) => s.slice(0, -1))
    if (['rules', 'setup'].includes(page)) return clear()
    if (state?.user.name) return home()
    reset('welcome')
  }
  async function refresh() {
    if (!sessionStorage.getItem(storeKey)) return
    const ticket = ++serial.current
    const data = await request('state')
    if (ticket === serial.current) {
      set(data)
      media.state = data
      if (!data.user.agreed) reset('rules')
      for (const [id, peer] of media.peers)
        if (peer.audio) peer.audio.muted = data.people?.some((p) => p.id === id && p.muted)
    }
    return data
  }
  async function login({ token }, recovered = false) {
    sessionStorage.setItem(storeKey, token)
    if (native) await bridge('session', { value: token })
    const data = await refresh()
    if (!data.user.agreed) return reset('rules')
    if (!data.user.name) return reset('setup')
    if (recovered) return reset('recovered')
    home()
  }
  async function execute(fn) {
    if (lock.current) return
    lock.current = true
    loading(true)
    try {
      await fn(request)
      await refresh()
    } catch (e) {
      error(e.message)
    } finally {
      lock.current = false
      loading(false)
    }
  }
  media.emit = show
  media.error = error
  media.refresh = () => refresh().catch((e) => error(e.message))
  media.openVideo = (id) => go('video', { id, incoming: true })
  useEffect(() => {
    const invite = new URL(location.href).searchParams.get('invite')
    if (invite) {
      localStorage.setItem('bemi.invite', invite)
      history.replaceState(null, '', '/')
    }
    async function restore() {
      try {
        const token = native ? await bridge('restoreSession') : sessionStorage.getItem(storeKey)
        if (token) await login({ token })
        else if (invite) go('pending', { code: invite })
      } catch (e) {
        error(e.message)
      } finally {
        start(true)
      }
    }
    restore()
    const release = () => media.release()
    window.addEventListener('blur', release)
    window.addEventListener('offline', release)
    window.addEventListener('pagehide', release)
    document.addEventListener('visibilitychange', () => {
      release()
      if (!document.hidden) media.refresh()
    })
    window.bemiInterrupted = release
    window.bemiInvite = (code) => {
      if (media.state?.user?.name) go('join', { code })
      else {
        localStorage.setItem('bemi.invite', code)
        go('pending', { code })
      }
    }
    window.bemiOrders = () => media.refresh()
  }, [])
  const active = state?.user.agreed && state.user.name ? state.user.id : null
  useEffect(() => {
    if (!active) return
    media.connect()
    const id = setInterval(() => {
      media.refresh()
      media.quality().catch(() => {})
    }, 15000)
    return () => {
      clearInterval(id)
      media.destroy()
    }
  }, [active])
  useEffect(() => {
    message('')
    document.querySelector('.app')?.scrollTo(0, 0)
    media.release()
    window.bemiBack = () => {
      if (!tabs[page]) back()
    }
  }, [page, stack.length])
  if (!ready) return <div className="loader" />
  const current = {
    state,
    status,
    media,
    page,
    params,
    go,
    reset,
    back,
    clear,
    login,
    execute,
    busy,
    toast,
    home,
    refresh,
    error
  }
  let Body = Settings
  if (
    [
      'welcome',
      'pending',
      'options',
      'login',
      'signup',
      'recover',
      'verify',
      'recovered',
      'rules',
      'setup',
      'edit',
      'microphone',
      'notifications'
    ].includes(page)
  )
    Body = Account
  if (
    [
      'home',
      'public',
      'live',
      'create',
      'join',
      'details',
      'editRoom',
      'invite',
      'room',
      'members'
    ].includes(page)
  )
    Body = Channels
  if (['friends', 'find', 'person', 'chat', 'video', 'report', 'safety', 'invitePerson'].includes(page))
    Body = Social
  if (['coins', 'history', 'effects', 'stickers'].includes(page)) Body = Wallet
  const sheet = ['effects', 'stickers', 'members', 'invitePerson'].includes(page) && stack.length > 1
  const parent = stack.at(-2)
  const Background = page === 'invitePerson' ? Social : Channels
  const theme = state?.prefs.theme || 'lavender'
  const unread = state?.people?.reduce((n, p) => n + (p.status === 'friend' ? p.unread : 0), 0)
  return (
    <Context.Provider value={current}>
      <div className={'app ' + theme + (tabs[page] ? ' tab' : '')} data-page={page}>
        {tabs[page] && (
          <div className="top">
            <h1>{labels[page]}</h1>
            <button aria-label={t('Tema', 'Theme')} className="icon" onClick={() => pick(true)}>
              <SlidersHorizontal size={22} />
            </button>
            <button
              aria-label={t('Pengaturan', 'Settings')}
              className="icon"
              onClick={() => go('settings')}
            >
              <Gear size={22} />
            </button>
          </div>
        )}
        {sheet ? (
          <>
            <div className="underlay" inert aria-hidden="true" data-page={parent.page}>
              <Context.Provider value={{ ...current, ...parent }}>
                {tabs[parent.page] && (
                  <div className="top">
                    <h1>{labels[parent.page]}</h1>
                    <SlidersHorizontal size={22} />
                    <Gear size={22} />
                  </div>
                )}
                <Background key={parent.page} />
              </Context.Provider>
            </div>
            <div className="shade routeShade" onClick={back}>
              <section
                className="routeSheet"
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <Body key={page + stack.length} />
              </section>
            </div>
          </>
        ) : (
          <Body key={page + stack.length} />
        )}
        {tabs[page] && (
          <nav>
            {Object.entries(tabs).map(([name, Icon]) => (
              <button
                key={name}
                aria-label={labels[name]}
                aria-current={name === page ? 'page' : undefined}
                onClick={() => reset(name)}
              >
                <Icon size={30} weight="bold" />
                {name === 'friends' && unread > 0 && <sup>{unread}</sup>}
              </button>
            ))}
          </nav>
        )}
        {picker && (
          <Modal close={() => pick(false)}>
            <h2>{t('Tema warna', 'Color theme')}</h2>
            <div className="quick">
              {Object.entries(themes).map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={theme === key}
                  onClick={() => execute((api) => api('settings', { theme: key }))}
                >
                  <span className={'swatch ' + key} />
                  {label}
                </button>
              ))}
            </div>
          </Modal>
        )}
        {busy && <div className="loader" />}
        {notice && <aside role="alert">{notice}</aside>}
      </div>
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
