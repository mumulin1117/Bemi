import React, { useState, useEffect, useRef } from 'react'
import {
  VideoCamera,
  Microphone,
  ChatCircle,
  PhoneDisconnect,
  DotsThree,
  PaperPlaneRight,
  Smiley,
  Image,
  UserPlus
} from '@phosphor-icons/react'
import {
  useApp,
  t,
  Row,
  Header,
  Modal,
  Button,
  Avatar,
  request,
  photo,
  bridge,
  native,
  asset
} from './common'
function Chat({ person }) {
  const { state, go, execute, error, params, refresh } = useApp()
  const [body, write] = useState('')
  const [messages, list] = useState([])
  const [menu, open] = useState('')
  const [voice, review] = useState('')
  const recorder = useRef(null)
  const [origin, setOrigin] = useState(0)
  const active = useRef(false)
  const end = useRef()
  const id = params.id
  const friend = state.people.some((p) => p.id === id && p.status === 'friend')
  useEffect(() => {
    let cancelled = false
    async function load() {
      let after = messages.at(-1)?.seq || 0
      const items = []
      while (!cancelled) {
        const batch = await request('messages', { id, after })
        items.push(...batch)
        if (batch.length < 40) break
        after = batch.at(-1).seq
      }
      if (cancelled || !items.length) return
      list((prev) => prev.concat(items))
      if (items.some((m) => m.dst === state.user.id && !m.seen)) {
        await request('read', { id, seq: items.at(-1).seq })
        await refresh()
      }
    }
    if (friend) load().catch((e) => error(e.message))
    return () => {
      cancelled = true
    }
  }, [state, friend])
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages, menu])
  useEffect(
    () => () => {
      active.current = false
      recorder.current?.stream.getTracks().forEach((track) => track.stop())
    },
    []
  )
  function send(kind, value) {
    if (!value.trim()) return
    const key = crypto.randomUUID()
    execute(async (api) => {
      await api('send', { id, key, kind, body: value })
      write('')
      review('')
      open('')
    })
  }
  async function record() {
    active.current = true
    try {
      if (native) await bridge('prepareAudio')
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch {
        active.current = false
        error('mic')
        return
      }
      if (!active.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      let rec
      try {
        rec = new MediaRecorder(stream)
      } catch {
        stream.getTracks().forEach((track) => track.stop())
        throw Error('mic')
      }
      recorder.current = rec
      const parts = []
      rec.ondataavailable = (e) => parts.push(e.data)
      rec.onstop = () => {
        clearTimeout(timer)
        stream.getTracks().forEach((track) => track.stop())
        if (!active.current) return
        const reader = new FileReader()
        reader.onload = () => {
          review(reader.result)
          open('review')
        }
        reader.readAsDataURL(new Blob(parts, { type: rec.mimeType.split(';')[0] }))
      }
      rec.start()
      open('recording')
      const timer = setTimeout(() => {
        if (rec.state === 'recording') rec.stop()
      }, 30000)
    } catch {
      error('mic')
    }
  }
  const call = () => go('video', { id })
  return (
    <>
      <Header
        action={
          <button aria-label={t('Lainnya', 'More')} onClick={() => open('more')}>
            <DotsThree size={30} />
          </button>
        }
      >
        {person?.name}
      </Header>
      <main className="conversation">
        {!friend ? (
          <p>{t('Obrolan tidak tersedia.', 'Chat unavailable.')}</p>
        ) : (
          <>
            {!messages.length && (
              <div className="center emptyChat">
                <Avatar user={person || {}} />
                <h2>{t('Belum ada pesan.', 'No messages yet.')}</h2>
              </div>
            )}
            {messages.map((m) => (
              <article key={m.seq} className={m.src === id ? 'bubble' : 'bubble mine'}>
                {m.kind === 'voice' ? (
                  <audio controls src={asset(m.body)} />
                ) : m.kind === 'image' ? (
                  <img src={asset(m.body)} alt="" />
                ) : /bemi:\/\/join\?invite=([A-Z0-9]{1,12})$/.test(m.body) ? (
                  <button onClick={() => go('join', { code: m.body.split('invite=').at(-1) })}>
                    {m.body}
                  </button>
                ) : (
                  m.body
                )}
                <small>
                  {new Date(m.at).toLocaleString(document.documentElement.lang, {
                    dateStyle: 'short',
                    timeStyle: 'short'
                  })}
                </small>
              </article>
            ))}
            <div ref={end} />
            <section className="composer">
              {menu === 'emoji' && (
                <Modal close={() => open('')}>
                  <h2>Emoji</h2>
                  <div className="emojiGrid">
                    {[...'😂😊😍💜😘🥹🤣👋🔥😎🤩🥰😭😴🙈👏💛☕🌈👍'].map((e) => (
                      <button
                        key={e}
                        onClick={() => {
                          write(body + e)
                          open('')
                        }}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </Modal>
              )}
              {['voice', 'recording', 'cancel'].includes(menu) ? (
                <>
                  <button
                    className="record primary white"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId)
                      setOrigin(e.clientY)
                      record()
                    }}
                    onPointerMove={(e) => {
                      if (active.current && recorder.current?.state === 'recording')
                        open(e.clientY < origin - 50 ? 'cancel' : 'recording')
                    }}
                    onPointerCancel={() => {
                      active.current = false
                      if (recorder.current?.state === 'recording') recorder.current.stop()
                      open('voice')
                    }}
                    onPointerUp={() => {
                      const cancel = menu === 'cancel'
                      if (cancel || recorder.current?.state !== 'recording') {
                        active.current = false
                        open('voice')
                      }
                      if (recorder.current?.state === 'recording') recorder.current.stop()
                    }}
                  >
                    {menu === 'cancel'
                      ? t('Lepas untuk batal', 'Release to cancel')
                      : menu === 'recording'
                        ? t('Geser ke atas untuk batal', 'Slide up to cancel')
                        : t('Tahan bicara', 'Hold to talk')}
                  </button>
                  <button onClick={() => open('')}>{t('Ketik', 'Keyboard')}</button>
                </>
              ) : voice ? (
                <>
                  <audio controls src={voice} />
                  <button onClick={() => review('')}>{t('Batalkan', 'Cancel')}</button>
                  <Button onClick={() => send('voice', voice)}>{t('Kirim', 'Send')}</Button>
                </>
              ) : (
                <>
                  <div className="line">
                    <button aria-label="Emoji" onClick={() => open(menu === 'emoji' ? '' : 'emoji')}>
                      <Smiley />
                    </button>
                    <input
                      placeholder={t('Pesan…', 'Message…')}
                      value={body}
                      maxLength={2000}
                      onChange={(e) => write(e.target.value)}
                    />
                    <button aria-label={t('Kirim', 'Send')} onClick={() => send('text', body)}>
                      <PaperPlaneRight />
                    </button>
                  </div>
                  <div className="line">
                    <button aria-label={t('Rekam', 'Record')} onClick={() => open('voice')}>
                      <Microphone />
                    </button>
                    <label>
                      <Image />
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          try {
                            const image = await photo(e.target.files[0], 1024)
                            if (image) send('image', image)
                          } catch {
                            error('invalid')
                          }
                        }}
                      />
                    </label>
                    <button aria-label="Video" onClick={call}>
                      <VideoCamera />
                    </button>
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </main>
      {menu === 'more' && (
        <Modal close={() => open('')}>
          <h2>{person?.name}</h2>
          <Row onClick={() => go('person', { person, id })}>{t('Lihat profil', 'View profile')}</Row>
          <Row onClick={() => go('safety', { person, id })}>
            {t('Privasi & keamanan', 'Privacy & safety')}
          </Row>
          <Row onClick={() => go('report', { id })}>{t('Laporkan', 'Report')}</Row>
        </Modal>
      )}
    </>
  )
}
function Video({ person }) {
  const { status, media, params, back, go } = useApp()
  const { local, remote, call, started, camera, mic, weak } = status
  const localView = useRef()
  const remoteView = useRef()
  const [now, time] = useState(Date.now())
  const [begun, begin] = useState(!!params.incoming)
  useEffect(() => {
    if (localView.current) localView.current.srcObject = local
    if (remoteView.current) remoteView.current.srcObject = remote
  }, [local, remote])
  useEffect(() => {
    const timer = setInterval(() => time(Date.now()), 1000)
    return () => {
      clearInterval(timer)
      if (media.status.call || media.attempt) media.hang()
    }
  }, [])
  const reasons = {
    cancelled: t('Panggilan dibatalkan', 'Call cancelled'),
    ended: t('Panggilan selesai', 'Call ended'),
    timeout: t('Tidak dijawab', 'No answer'),
    declined: t('Panggilan ditolak', 'Call declined'),
    lost: t('Koneksi terputus', 'Connection lost'),
    friends: t('Khusus teman', 'Friends only'),
    denied: t('Izin ditolak', 'Permission denied'),
    busy: t('Sibuk', 'Busy')
  }
  const reason = person?.status !== 'friend' ? 'friends' : begun && !call ? status.reason : null
  const incoming = call?.phase === 'incoming'
  const seconds = Math.max(0, Math.floor((now - started) / 1000))
  function toggle(kind) {
    const track = local.getTracks().find((x) => x.kind === kind)
    if (!track) return
    track.enabled = !track.enabled
    media.update({ [kind === 'video' ? 'camera' : 'mic']: track.enabled })
  }
  if (reason === 'friends')
    return (
      <>
        <Header>{t('Panggilan video', 'Video call')}</Header>
        <main className="center">
          <section className="videoIssue">
            <h1>⊘</h1>
            <h2>{reasons.friends}</h2>
            <p>
              {t(
                'Tambahkan sebagai teman untuk memulai panggilan.',
                'You need to be friends to start a video call.'
              )}
            </p>
            <Button onClick={back}>{t('Kembali', 'Back')}</Button>
          </section>
        </main>
      </>
    )
  if (reason && ['ended', 'timeout', 'lost', 'declined', 'cancelled'].includes(reason))
    return (
      <>
        <Header>{t('Panggilan video', 'Video call')}</Header>
        <main className="center">
          <section className="videoIssue callResult">
            <div className="picker">
              <Avatar user={person} />
              <PhoneDisconnect size={24} weight="fill" />
            </div>
            <h2>{reasons[reason]}</h2>
            <Button
              onClick={() => {
                media.update({ reason: null })
                begin(false)
              }}
            >
              <VideoCamera size={20} weight="fill" />
              {t('Hubungi lagi', 'Call again')}
            </Button>
            <Button
              className="white"
              onClick={() => {
                back()
                go('chat', { id: person.id, person })
              }}
            >
              <ChatCircle size={20} />
              {t('Kirim pesan ke', 'Message')} {person.name}
            </Button>
            <button className="link" onClick={back}>
              {t('Selesai', 'Done')}
            </button>
          </section>
        </main>
      </>
    )
  if (!begun && !incoming)
    return (
      <>
        <Header>{t('Panggilan video', 'Video call')}</Header>
        <main className="center">
          <h3>{person.name}</h3>
          <div className="videoPoster">
            <Avatar user={person} />
          </div>
        </main>
        <div className="shade cameraPrompt">
          <section className="videoIssue">
            <div>
              <VideoCamera size={42} />
              <Microphone size={42} />
            </div>
            <h2>{t('Kamera & mikrofon', 'Camera & microphone')}</h2>
            <p>{t('Untuk panggilan video dengan teman.', 'For video calls with friends.')}</p>
            <Button
              onClick={() => {
                begin(true)
                media.update({ reason: null })
                media.video(params.id)
              }}
            >
              {t('Izinkan', 'Allow')}
            </Button>
            <button className="link" onClick={back}>
              {t('Nanti', 'Not now')}
            </button>
          </section>
        </div>
      </>
    )
  return (
    <main className="video">
      <video playsInline autoPlay ref={remoteView} />
      <video playsInline muted autoPlay ref={localView} />
      <div>
        <h2>{person?.name}</h2>
        {!remote && <Avatar user={person || {}} />}
        <h2>
          {reason
            ? reasons[reason]
            : started
              ? new Date(seconds * 1000).toISOString().slice(14, 19)
              : incoming
                ? t('Panggilan masuk', 'Incoming call')
                : begun
                  ? t('Memanggil…', 'Calling…')
                  : t('Izinkan kamera dan mikrofon', 'Allow camera and microphone')}
        </h2>
        {weak && <p>{t('Sinyal lemah, hanya audio', 'Weak connection, audio only')}</p>}
        {reason === 'denied' && (
          <Button onClick={() => bridge('settings').catch(() => {})}>
            {t('Pengaturan', 'Settings')}
          </Button>
        )}
        {!reason && incoming && (
          <Button
            onClick={() => {
              begin(true)
              media.update({ reason: null })
              media.video(params.id, call?.id)
            }}
          >
            {t('Jawab', 'Answer')}
          </Button>
        )}
        {local && (
          <div className="line">
            <button aria-pressed={mic} onClick={() => toggle('audio')}>
              <Microphone size={30} /> {mic ? 'On' : 'Off'}
            </button>
            <button aria-pressed={camera} onClick={() => toggle('video')}>
              <VideoCamera size={30} /> {camera ? 'On' : 'Off'}
            </button>
          </div>
        )}
        <Button
          className="danger"
          aria-label={call ? t('Akhiri', 'Hang up') : t('Kembali', 'Back')}
          onClick={() => {
            if (call) media.hang()
            else back()
          }}
        >
          {call ? <PhoneDisconnect size={28} /> : t('Kembali', 'Back')}
        </Button>
      </div>
    </main>
  )
}
export default function Social() {
  const { state, page, params, go, execute, back, toast } = useApp()
  const people = state.people
  const [group, choose] = useState(0)
  const [q, type] = useState('')
  const [results, list] = useState([])
  const [modal, open] = useState('')
  const [reason, pick] = useState('')
  const [body, write] = useState('')
  const id = params.id
  const person = people.find((p) => p.id === id) || params.person
  const friends = people.filter((p) => p.status === 'friend')
  const requests = people.filter((p) => ['in', 'out'].includes(p.status))
  const groups = [friends, people.filter((p) => p.status === 'none'), requests]
  const find = t('Cari teman', 'Find friends')
  const report = t('Laporkan', 'Report')
  const block = t('Blokir', 'Block')
  const remove = t('Hapus teman', 'Remove friend')
  const invite = t('Undang ke kanal', 'Invite to channel')
  const safety = t('Privasi & keamanan', 'Privacy & safety')
  const status = person?.status
  function relation(kind, target = id) {
    execute(async (api) => {
      await api('relation', { id: target, kind })
      open('')
      if (['block', 'remove', 'unblock'].includes(kind)) back()
    })
  }
  if (page === 'friends' || page === 'find') {
    const items = page === 'find' ? results : groups[group]
    return (
      <>
        {page === 'find' && <Header>{find}</Header>}
        <main>
          {page === 'find' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                execute(async (api) => list(await api('search', { q })))
              }}
            >
              <input autoFocus value={q} onChange={(e) => type(e.target.value)} placeholder={find} />
              <Button type="submit" disabled={!q.trim()}>
                {find}
              </Button>
            </form>
          ) : (
            <>
              <Row onClick={() => go('find')} tail={<UserPlus size={23} />}>
                ⚲　{find}
              </Row>
              <div className="rail">
                {[
                  t('Teman', 'Friends') + ' ' + friends.length,
                  t('Saran', 'Suggestions'),
                  t('Permintaan', 'Requests') + ' ' + requests.length
                ].map((label, i) => (
                  <button
                    key={label}
                    className={group === i ? 'selected' : ''}
                    onClick={() => choose(i)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          <section className="list">
            {items.map((p) => (
              <React.Fragment key={p.id}>
                <Row photo={p} onClick={() => go('person', { person: p, id: p.id })}>
                  {p.name} {p.unread > 0 && <sup>{p.unread}</sup>}
                  {p.status === 'out' && ' ↗'}
                  {p.status === 'in' && ' ↙'}
                </Row>
                {page === 'friends' && group !== 0 && (
                  <div className="relationActions">
                    {p.status === 'none' && (
                      <Button onClick={() => relation('request', p.id)}>
                        {t('Tambah teman', 'Add friend')}
                      </Button>
                    )}
                    {p.status === 'in' && (
                      <>
                        <Button onClick={() => relation('accept', p.id)}>
                          {t('Terima', 'Accept')}
                        </Button>
                        <Button className="white" onClick={() => relation('reject', p.id)}>
                          {t('Tolak', 'Decline')}
                        </Button>
                      </>
                    )}
                    {p.status === 'out' && (
                      <Button className="white" onClick={() => relation('cancel', p.id)}>
                        {t('Batalkan permintaan', 'Cancel request')}
                      </Button>
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
          </section>
          {!items.length && (
            <div className={page === 'friends' && group === 0 ? 'panel emptyFriends' : 'center'}>
              {page === 'friends' && <UserPlus size={54} weight="fill" />}
              <h2>
                {page === 'find'
                  ? q && t('Tidak ditemukan', 'No results')
                  : group === 0
                    ? t('Belum ada teman', 'No friends yet')
                    : group === 1
                      ? t('Tidak ada saran', 'No suggestions')
                      : t('Tidak ada permintaan', 'No requests')}
              </h2>
              {page === 'friends' && group !== 1 && <Button onClick={() => go('find')}>{find}</Button>}
            </div>
          )}
        </main>
      </>
    )
  }
  if (page === 'chat') return <Chat person={person} />
  if (page === 'video') return <Video person={people.find((p) => p.id === id)} />
  if (page === 'report') {
    const reasons = [
      ['spam', 'Spam'],
      ['harassment', t('Pelecehan', 'Harassment')],
      ['hate', t('Kebencian', 'Hate speech')],
      ['impersonation', t('Penyamaran', 'Impersonation')],
      ['other', t('Lainnya', 'Other')]
    ]
    return (
      <>
        <Header>{report}</Header>
        <main>
          {modal === 'done' ? (
            <>
              <div className="successMark">✓</div>
              <h1 className="center">{t('Laporan diterima', 'Report received')}</h1>
              <Button onClick={back}>{t('Selesai', 'Done')}</Button>
            </>
          ) : (
            <>
              <section className="list">
                {reasons.map(([key, text]) => (
                  <Row key={key} onClick={() => pick(key)} tail={reason === key ? '●' : '○'}>
                    {text}
                  </Row>
                ))}
              </section>
              <textarea
                value={body}
                placeholder={t('Detail', 'Details')}
                maxLength={1000}
                onChange={(e) => write(e.target.value)}
              />
              <Button
                disabled={!reason}
                onClick={() =>
                  execute(async (api) => {
                    await api('report', { id, room: params.room, body, reason })
                    open('done')
                  })
                }
              >
                {report}
              </Button>
            </>
          )}
        </main>
      </>
    )
  }
  if (page === 'invitePerson') {
    const rooms = state.rooms.filter((r) => r.owner)
    return (
      <>
        <Header>{t('Bagikan undangan', 'Share an invite')}</Header>
        <main>
          <p>
            {t('Pilih kanal untuk dibagikan dengan', 'Choose a channel to share with')} {person?.name}.
          </p>
          {!rooms.length && t('Belum ada kanal', 'No channels yet')}
          {rooms.map((r) => (
            <Row
              key={r.id}
              onClick={() =>
                execute(async (api) => {
                  if (r.members.some((p) => p.id === id))
                    return toast(t('Sudah menjadi anggota', 'Already a member'))
                  await api('send', {
                    id,
                    key: crypto.randomUUID(),
                    kind: 'text',
                    body: r.name + ' · bemi://join?invite=' + r.code
                  })
                  toast(t('Terkirim', 'Sent'))
                  back()
                })
              }
            >
              {r.name}
              <small>
                {r.members.some((p) => p.id === id)
                  ? t('Sudah menjadi anggota', 'Already a member')
                  : t('Kirim undangan', 'Share an invite')}
              </small>
            </Row>
          ))}
          <Button onClick={() => go('create')}>+ {t('Buat kanal', 'Create channel')}</Button>
        </main>
      </>
    )
  }
  const shared = state.rooms.filter((r) => r.joined && r.members.some((p) => p.id === id))
  return (
    <>
      <Header
        action={
          <button aria-label={t('Lainnya', 'More')} onClick={() => open('more')}>
            <DotsThree size={28} />
          </button>
        }
      >
        {page === 'safety' ? safety : t('Profil', 'Profile')}
      </Header>
      <main className="center">
        <div className={page === 'safety' ? 'safetyPerson' : 'profilePoster'}>
          <Avatar user={person || {}} />
          {status === 'friend' && <strong>✓ {t('Teman', 'Friends')}</strong>}
          <div className="profileCaption">
            <h1>{person?.name}</h1>
            <p>{person?.bio}</p>
          </div>
        </div>
        {page === 'safety' ? (
          <section className="list">
            <Row
              tail={<span className={'switch' + (person?.muted ? ' on' : '')} />}
              onClick={() => relation(person?.muted ? 'unmute' : 'mute')}
            >
              {t('Bisukan', 'Mute')} {person?.name}
            </Row>
            <Row onClick={() => open('block')}>{block}</Row>
            <Row onClick={() => go('report', { id })}>{report}</Row>
          </section>
        ) : (
          <>
            {status === 'friend' ? (
              <div className="actions">
                <button aria-label="Chat" onClick={() => go('chat', { id, person })}>
                  <ChatCircle size={26} />
                </button>
                <button aria-label="Video" onClick={() => go('video', { id })}>
                  <VideoCamera size={26} />
                </button>
              </div>
            ) : status === 'in' ? (
              <>
                <Button onClick={() => relation('accept')}>{t('Terima', 'Accept')}</Button>
                <Button onClick={() => relation('reject')}>{t('Tolak', 'Decline')}</Button>
              </>
            ) : status === 'out' ? (
              <Button onClick={() => relation('cancel')}>
                {t('Batalkan permintaan', 'Cancel request')}
              </Button>
            ) : status === 'block' ? (
              <Button onClick={() => relation('unblock')}>{t('Buka blokir', 'Unblock')}</Button>
            ) : (
              <Button onClick={() => relation('request')}>{t('Tambah teman', 'Add friend')}</Button>
            )}
            <h3>
              {t('Kanal bersama', 'Shared channels')} · {shared.length}
            </h3>
            {shared.map((r) => (
              <Row key={r.id} onClick={() => go('details', { id: r.id })}>
                {r.name}
              </Row>
            ))}
          </>
        )}
        {modal && (
          <Modal close={() => open('')}>
            {modal === 'more' ? (
              <>
                {status === 'friend' && (
                  <>
                    <Row onClick={() => go('invitePerson', { id })}>{invite}</Row>
                    <Row onClick={() => open('remove')}>{remove}</Row>
                  </>
                )}
                <Row onClick={() => go('safety', { id, person })}>{safety}</Row>
                <Row onClick={() => open('block')}>{block}</Row>
                <Row onClick={() => go('report', { id })}>{report}</Row>
              </>
            ) : (
              <>
                <h2>
                  {modal === 'remove' ? remove : block} · {person?.name}?
                </h2>
                <p>
                  {t(
                    'Kalian tidak bisa mengobrol atau melakukan panggilan lagi.',
                    'You will no longer be able to chat or call each other.'
                  )}
                </p>
                <Button className="danger" onClick={() => relation(modal)}>
                  {modal === 'remove' ? remove : block}
                </Button>
              </>
            )}
          </Modal>
        )}
      </main>
    </>
  )
}
