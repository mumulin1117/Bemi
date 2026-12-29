import React, { useState, useEffect } from 'react'
import {
  Radio,
  ShieldCheck,
  Question,
  Info,
  LockKey,
  Microphone,
  SlidersHorizontal
} from '@phosphor-icons/react'
import { Header, Row, Modal, Button, Avatar, bridge, native, t, en, useApp, asset } from './common'
import drafts from './drafts.json'
const labels = {
  settings: t('Ruangmu', 'Your space'),
  edit: t('Edit profil', 'Edit profile'),
  coins: t('Koin saya', 'My coins'),
  sound: t('Suara & sentuhan', 'Sound & feel'),
  privacy: t('Privasi & waktu tenang', 'Privacy & quiet time'),
  permissions: t('Izin aplikasi', 'App permissions'),
  theme: t('Tema warna', 'Color theme'),
  account: t('Akun & akses', 'Account & access'),
  delete: t('Hapus akun', 'Delete account'),
  logout: t('Keluar', 'Log out'),
  help: t('Bantuan', 'Help'),
  about: t('Tentang Bemi', 'About Bemi'),
  177: t('Perjanjian Pengguna', 'User Agreement'),
  178: t('Kebijakan Privasi', 'Privacy Policy')
}
export const themes = {
  lavender: t('Lavender', 'Lavender'),
  peach: t('Persik', 'Peach'),
  mint: 'Mint',
  sky: t('Langit', 'Sky'),
  rose: t('Mawar', 'Rose')
}
const legal = {
  177: [
    'Perjanjian Pengguna',
    'Draf pratinjau · 9 November 2026',
    'Dokumen ini menjelaskan prototipe. Pilihan persetujuan dalam pratinjau bukan penerimaan kontrak layanan aktif.',
    '01',
    'Tentang pratinjau ini',
    'Bemi adalah konsep walkie-talkie pribadi untuk teman. Demonstrasi interaktif ini tidak menyediakan akun, verifikasi email, atau layanan suara nyata.',
    '02',
    'Bersikap baik',
    'Dilarang melecehkan, mengancam, menyamar, atau menyebarkan informasi pribadi orang lain tanpa izin.',
    '03',
    'Undangan dan akses',
    'Bagikan kode privat hanya dengan orang yang ingin diundang. Atur ulang bila perlu.',
    '04',
    'Berteman, bukan bantuan darurat',
    'Jangan mengandalkan pratinjau untuk komunikasi darurat. Indikator kehadiran dan suara hanya untuk demonstrasi.',
    '05',
    'Ketentuan menyusul',
    'Operator, persyaratan pengguna, yurisdiksi, kontak dan ketentuan akhir harus dikonfirmasi sebelum rilis. Draf ini bukan perjanjian final.',
    'Kembali'
  ],
  178: [
    'Kebijakan Privasi',
    'Draf pratinjau · 9 November 2026',
    'Dokumen ini menjelaskan prototipe. Pilihan persetujuan dalam pratinjau bukan penerimaan kontrak layanan aktif.',
    '01',
    'Penyimpanan pratinjau',
    'Nama, bio, kanal, preferensi, dan contoh email disimpan secara lokal di browser. Jangan masukkan informasi sensitif.',
    '02',
    'Suara',
    'Pratinjau browser tidak merekam, mengirim, atau menyimpan audio mikrofon. Percakapan, pendengar dan izin disimulasikan.',
    '03',
    'Teman',
    'Profil teman hanyalah contoh. Kode undangan dan pemblokiran tidak menghubungkan akun nyata.',
    '04',
    'Pilihan',
    'Edit profil, jeda mendengarkan, atau kelola contoh pengguna yang diblokir. Hapus akun di Akun & akses untuk menghapus data lokal.',
    '05',
    'Sebelum peluncuran',
    'Kebijakan akhir harus menyebutkan operator, kontak, penyedia layanan, lokasi penyimpanan, masa retensi, dan hak pengguna. Draf ini belum menetapkan ketentuan tersebut.',
    'Kembali'
  ]
}
const faq = [
  [
    t('Bagaimana cara bicara?', 'How do I talk?'),
    t('Tahan untuk bicara. Lepas untuk berhenti.', 'Hold to talk. Release to stop.')
  ],
  [
    t('Bisa bicara bersamaan?', 'Can everyone talk at once?'),
    t('Satu orang per giliran, maksimal 30 detik.', 'One speaker at a time, up to 30 seconds.')
  ],
  [
    t('Siapa yang bisa mendengar?', 'Who can hear me?'),
    t('Pendengar di kanal aktif.', 'Listeners in the active channel.')
  ],
  [
    t('Butuh ketenangan?', 'What if I need some quiet?'),
    t('Jeda kanal atau aktifkan mode tenang.', 'Pause listening or enable quiet mode.')
  ],
  [
    t('Apakah percakapan disimpan?', 'Are conversations saved?'),
    t(
      'Suara langsung tidak direkam. Pesan pribadi disimpan.',
      'Live audio is not recorded. Private messages are stored.'
    )
  ],
  [
    t('Bagaimana cara mengundang teman?', 'How do I invite a friend?'),
    t('Buka detail kanal dan salin kode.', 'Open channel details and copy the invite code.')
  ]
]
export default function Settings() {
  const { page, state, go, execute, back, clear, toast } = useApp()
  const [text, write] = useState('')
  const [modal, open] = useState(false)
  const [permissions, update] = useState({})
  const user = state?.user
  const prefs = state?.prefs
  const blocked = state?.people?.filter((x) => x.status === 'block') || []
  useEffect(() => {
    if (page !== 'permissions' || !native) return
    const load = () =>
      bridge('permissions')
        .then(update)
        .catch(() => {})
    load()
    window.addEventListener('focus', load)
    document.addEventListener('visibilitychange', load)
    return () => {
      window.removeEventListener('focus', load)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])
  function route(key, Icon) {
    return (
      <Row onClick={() => go(key)}>
        {Icon && <Icon size={22} />} {labels[key]}
      </Row>
    )
  }
  function toggle(key, label) {
    const enabled = prefs[key] ?? key !== 'quiet'
    return (
      <Row
        tail={
          <span className={'switch' + (enabled ? ' on' : '')} role="switch" aria-checked={enabled} />
        }
        onClick={() => execute((api) => api('settings', { [key]: !enabled }))}
      >
        {label}
      </Row>
    )
  }
  const draft = (en ? drafts : legal)[page]
  return (
    <>
      <Header>{labels[page]}</Header>
      <main>
        {page === 'settings' && (
          <>
            <div className="center">
              <div className="picker">
                <Avatar user={user} />
              </div>
              <h2>{user.name}</h2>
              <button className="icon edit" onClick={() => go('edit')}>
                ✎ {labels.edit} ›
              </button>
            </div>
            <section className="list">
              <Row onClick={() => go('coins')}>
                <img className="gem" src={asset('/images/purple-diamond.png')} alt="" /> {labels.coins}
                <small>
                  {state.balance} {t('koin', 'coins')}
                </small>
              </Row>
              {route('sound', SlidersHorizontal)}
              {route('privacy', ShieldCheck)}
            </section>
            <section className="list">
              {route('help', Question)}
              {route('about', Info)}
            </section>
            <section className="list">
              {route('account', LockKey)}
              {route('permissions', Microphone)}
              {route('178', ShieldCheck)}
              {route('177', Info)}
              {route('delete')}
            </section>
          </>
        )}
        {page === 'sound' && (
          <section className="list">
            {route('theme')}
            {toggle('tones', t('Nada bicara', 'Talk tones'))}
            {toggle('haptics', t('Getaran', 'Haptic feedback'))}
            {toggle('reminders', t('Pengingat teman', 'Friend reminders'))}
          </section>
        )}
        {page === 'privacy' && (
          <>
            {toggle('quiet', t('Mode tenang', 'Quiet mode'))}
            <p>{t('Masuk dengan audio dijeda.', 'Join channels with listening paused.')}</p>
            <h2>
              {t('Orang diblokir', 'Blocked people')} · {blocked.length}
            </h2>
            {!blocked.length && t('Tidak ada yang diblokir.', 'No blocked people.')}
            {blocked.map((p) => (
              <Row
                key={p.id}
                photo={p}
                tail={t('Buka blokir', 'Unblock')}
                onClick={() => execute((api) => api('relation', { id: p.id, kind: 'unblock' }))}
              >
                {p.name}
              </Row>
            ))}
          </>
        )}
        {page === 'permissions' &&
          ['microphone', 'camera', 'notifications'].map((key, i) => (
            <Row
              key={key}
              tail={permissions[key] ? '✓' : '–'}
              onClick={() => execute(() => bridge('settings'))}
            >
              {
                [t('Mikrofon', 'Microphone'), t('Kamera', 'Camera'), t('Notifikasi', 'Notifications')][
                  i
                ]
              }
            </Row>
          ))}
        {page === 'theme' && (
          <>
            <div className="palette">
              {Object.entries(themes).map(([key, label]) => (
                <button
                  className={'swatch ' + key}
                  aria-pressed={(prefs.theme || 'lavender') === key}
                  key={key}
                  onClick={() => execute((api) => api('settings', { theme: key }))}
                >
                  {label}
                </button>
              ))}
            </div>
            <article className="panel themePreview">
              <Radio size={39} weight="fill" />
              <h2>{state.rooms.find((r) => r.owner)?.name || 'Bemi'}</h2>
              <div>
                {t('Tahan bicara', 'Hold to talk')} <Microphone size={22} />
              </div>
            </article>
          </>
        )}
        {page === 'account' && (
          <>
            <Avatar user={user} />
            <p>{user.email || t('Tidak ada email tertaut', 'No linked email')}</p>
            <section className="list">
              <Row onClick={() => open('switch')}>
                {t('Masuk dengan email lain', 'Sign in with another email')}
              </Row>
              <Row onClick={() => open('recover')}>{t('Pulihkan akses', 'Recover access')}</Row>
            </section>
            <Row onClick={() => open('logout')}>{labels.logout}</Row>
            {route('delete')}
            {modal && (
              <Modal close={() => open(false)}>
                <h2>{labels.logout}?</h2>
                <Button
                  onClick={() =>
                    execute(async (api) => {
                      await api('logout')
                      clear()
                      if (modal === 'switch') go('login')
                      if (modal === 'recover') go('recover', { email: user.email || '' })
                    })
                  }
                >
                  {labels.logout}
                </Button>
              </Modal>
            )}
          </>
        )}
        {page === 'delete' && (
          <>
            <h1>{labels.delete}</h1>
            <p>
              {t(
                'Profil, kanal milikmu, dan pesan akan dihapus permanen dari server. Saldo akan hilang.',
                'Your profile, owned channels and messages will be permanently deleted from the server. Your balance will be lost.'
              )}
            </p>
            <label>
              {t('Ketik DELETE untuk konfirmasi', 'Type DELETE to confirm')}
              <input
                value={text}
                placeholder="DELETE"
                maxLength={6}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <Button
              className="danger"
              disabled={text !== 'DELETE'}
              onClick={() =>
                execute(async (api) => {
                  await api('delete', { confirm: text })
                  clear()
                })
              }
            >
              {labels.delete}
            </Button>
          </>
        )}
        {page === 'help' && (
          <>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
            <textarea
              placeholder={t('Ceritakan masalahmu', 'Describe your issue')}
              maxLength={1000}
              value={text}
              onChange={(e) => write(e.target.value)}
            />
            <Button
              disabled={!text.trim()}
              onClick={() =>
                execute(async (api) => {
                  await api('report', { reason: 'help', body: text })
                  write('')
                  toast(t('Terkirim', 'Sent'))
                })
              }
            >
              {t('Kirim', 'Send')}
            </Button>
          </>
        )}
        {page === 'about' && (
          <>
            <div className="mark">
              <Radio size={48} weight="fill" />
            </div>
            <h1>Bemi</h1>
            <p>1.0</p>
            {route('177')}
            {route('178')}
            {route('help')}
          </>
        )}
        {draft && (
          <>
            <b>
              {t(
                'Draf prototipe · Menunggu persetujuan operator',
                'Prototype draft · Pending operator approval'
              )}
            </b>
            <p>
              {t(
                'Versi uji ini memakai server nyata dan dapat mengirim audio. Teks di bawah hanya menjelaskan prototipe lama.',
                'This test build uses a real server and can transmit audio. The draft below describes the earlier prototype only.'
              )}
            </p>
            {draft
              .slice(0, -1)
              .map((line, i) => (i % 3 === 0 ? <h2 key={i}>{line}</h2> : <p key={i}>{line}</p>))}
            <Button onClick={back}>{draft.at(-1)}</Button>
          </>
        )}
      </main>
    </>
  )
}
