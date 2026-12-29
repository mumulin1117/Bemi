import React, { useState, useRef, useEffect } from 'react'
import {
  Ticket,
  Plus,
  LockKey,
  Microphone,
  Flag,
  UserPlus,
  Radio,
  Smiley,
  MagicWand,
  SignOut,
  PauseCircle
} from '@phosphor-icons/react'
import { useApp, Button, t, Avatar, Header, Row, Modal } from './common'
import { Stickers } from './Wallet'
const digits = (n) => String(n).padStart(2, '0')
const joinLabel = t('Gabung', 'Join')
function Portraits({ people }) {
  const { go } = useApp()
  return (
    <div className="faces">
      {people.map((p) => (
        <button key={p.id} onClick={() => go('person', { person: p, id: p.id })}>
          <Avatar user={p} />
          <strong>● {p.name}</strong>
        </button>
      ))}
    </div>
  )
}
export default function Channels() {
  const { state, status, media, page, params, go, back, reset, execute, toast } = useApp()
  const { user, rooms, people } = state
  const own = rooms.filter((r) => r.owner)
  const publicRooms = rooms.filter((r) => !r.owner)
  const [frequency, tune] = useState(0)
  const [switchTo, confirm] = useState()
  const [modal, open] = useState('')
  const [person, select] = useState()
  const [blockId, setBlockId] = useState()
  const [found, result] = useState()
  const [copied, setCopied] = useState(false)
  const [code, setCode] = useState(params.code || '')
  const [name, setName] = useState(params.name || '')
  const [about, describe] = useState(params.about || '')
  const [validation, invalid] = useState(false)
  const swipe = useRef(0)
  const room = rooms.find((r) => r.id === params.id)
  const id = room?.id
  const owner = room?.owner === user.id
  const visible = (p) => p.id !== user.id && !people.some((x) => x.status === 'block' && x.id === p.id)
  const enter = (r) => {
    if (media.room && media.room !== r.id) return confirm(r)
    join(r)
  }
  function join(r) {
    confirm(null)
    execute(async (api) => {
      const previous = rooms.find((item) => item.id === media.room)
      await api('join', { id: r.id, code })
      if (previous && !previous.owner && previous.id !== r.id) await api('leave', { id: previous.id })
      await media.refresh()
      media.enter(r.id)
      go('room', { id: r.id })
    })
  }
  const dialog = switchTo && (
    <Modal close={() => confirm(null)}>
      <h2>{t('Pindah kanal?', 'Switch channel?')}</h2>
      <Button onClick={() => join(switchTo)}>{switchTo.name}</Button>
    </Modal>
  )
  const details = (r) => go('details', { id: r.id })
  const create = t('Buat', 'Create')
  const invite = t('Undang teman', 'Invite friends')
  const leave = t('Keluar kanal', 'Leave channel')
  const remove = t('Hapus kanal', 'Delete channel')
  const edit = t('Edit kanal', 'Edit channel')
  const all = t('Lihat semua', 'View all')
  const report = t('Laporkan', 'Report')
  const listening = t('mendengarkan', 'listening')
  const empty = t('Tidak ada pendengar', 'No one listening')
  useEffect(() => {
    if (page === 'join' && params.code)
      execute(async (api) => result(await api('lookup', { code: params.code })))
  }, [])
  if (page === 'home')
    return (
      <main className="wide">
        <div className="actions">
          <button onClick={() => go('create')}>
            <Plus size={19} />
            {create}
          </button>
          <button onClick={() => go('join')}>
            <Ticket size={19} />
            {t('Gabung dengan kode', 'Join with code')}
          </button>
        </div>
        {!own.length && (
          <article className="empty">
            <div>
              <Radio size={65} weight="fill" />〰<Radio size={65} weight="fill" />
            </div>
            <h2>{t('Belum ada kanal', 'No channels yet.')}</h2>
            {t('Buat kanal atau gabung dengan kode.', 'Create a channel or join with a code.')}
          </article>
        )}
        {own.map((r, i) => {
          const online = r.members.filter((p) => visible(p) && r.online.includes(p.id))
          return (
            <article className={i && !online.length ? 'strip' : 'panel'} key={r.id}>
              <button className="title" onClick={() => details(r)}>
                <span>
                  {!i && (
                    <small>
                      <LockKey weight="fill" /> {t('Pribadi', 'Private')}
                    </small>
                  )}
                  {r.name}
                </span>
                <b>{digits(r.num)}</b>
              </button>
              {!i && (
                <Portraits people={(online.length ? online : r.members.filter(visible)).slice(0, 2)} />
              )}
              <div className={i ? 'line' : 'center'}>
                <button onClick={() => go('members', { id: r.id })}>
                  {online.length ? online.length + ' ' + listening : empty}
                </button>
                <Button onClick={() => enter(r)}>
                  {media.room === r.id
                    ? status.paused
                      ? t('Dijeda', 'Paused')
                      : listening
                    : joinLabel}
                </Button>
              </div>
            </article>
          )
        })}
        {dialog}
      </main>
    )
  if (page === 'live') {
    const friends = people.filter((p) => p.status === 'friend')
    const active = rooms.filter((r) => r.online.some((id) => friends.some((p) => p.id === id)))
    return (
      <main>
        {active.length ? (
          active.map((r) => (
            <article key={r.id} className="panel">
              <h2>{r.name}</h2>
              <Portraits people={friends.filter((p) => r.online.includes(p.id))} />
              <Button onClick={() => enter(r)}>{joinLabel}</Button>
            </article>
          ))
        ) : (
          <div className="center">
            <Radio size={70} />
            <h2>{t('Belum ada teman mengudara', 'No friends on air')}</h2>
          </div>
        )}
        {dialog}
      </main>
    )
  }
  if (page === 'public') {
    const r = publicRooms[frequency]
    const full = r.members.length >= 100 && !r.joined
    return (
      <main className="wide">
        <article
          className="panel center dial"
          onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const delta = swipe.current - e.changedTouches[0].clientX
            if (Math.abs(delta) > 35) tune(Math.max(0, Math.min(4, frequency + Math.sign(delta))))
          }}
        >
          <button onClick={() => details(r)}>{t('FREKUENSI PUBLIK', 'PUBLIC FREQUENCY')} ⓘ</button>
          <div className="line">
            <button
              aria-label={t('Sebelumnya', 'Previous')}
              disabled={frequency === 0}
              onClick={() => tune(frequency - 1)}
            >
              ←
            </button>
            <div className="frequency">{r.num}</div>
            <button
              aria-label={t('Berikutnya', 'Next')}
              disabled={frequency === publicRooms.length - 1}
              onClick={() => tune(frequency + 1)}
            >
              →
            </button>
          </div>
          <small>{t('KANAL', 'CHANNEL')}</small>
          <div className="sampleMembers">
            {r.members.slice(0, 3).map((person) => (
              <Avatar key={person.id} user={person} />
            ))}
            {r.members.length === 0 && <Radio size={35} />}
            {r.members.length > 3 && <span className="avatar">+{r.members.length - 3}</span>}
          </div>
          <p>{r.members.length} / 100</p>
          <Button disabled={r.offline || full} onClick={() => enter(r)}>
            {r.offline ? t('Luring', 'Offline') : full ? t('Penuh', 'Full') : joinLabel}
          </Button>
          <p>
            {t(
              'Siapa pun bisa bergabung. Jaga informasi pribadi.',
              'Anyone can join. Keep personal details private.'
            )}
          </p>
        </article>
        <div className="rail">
          {publicRooms.map((item, i) => (
            <button className={i === frequency ? 'selected' : ''} key={item.id} onClick={() => tune(i)}>
              {item.num}
              <small>{item.offline ? '–' : item.members.length}</small>
            </button>
          ))}
        </div>
        <p className="center">{t('Geser untuk memilih', 'Swipe to tune')}</p>
        {dialog}
      </main>
    )
  }
  if (page === 'create' || page === 'editRoom') {
    const editing = page === 'editRoom'
    const title = editing ? edit : t('Buat kanal', 'Create a channel')
    return (
      <>
        <Header>{title}</Header>
        <main>
          <label>
            {t('Nama kanal', 'Channel name')}
            <input
              value={name}
              maxLength={26}
              placeholder={t('Misalnya, Sahabat', 'e.g. The usual suspects')}
              onChange={(e) => {
                setName(e.target.value)
                invalid(false)
              }}
            />
          </label>
          <small>{name.length}/26</small>
          {validation && <p role="alert">{t('Masukkan 2–26 karakter.', 'Enter 2–26 characters.')}</p>}
          <label>
            {t('Tentang kanal', 'About this channel')}
            <textarea value={about} maxLength={90} onChange={(e) => describe(e.target.value)} />
          </label>
          <small>{about.length}/90</small>
          {!editing && <Row tail={<LockKey />}>{t('Kanal pribadi', 'Private channel')}</Row>}
          <Button
            onClick={() => {
              if (name.trim().length < 2) return invalid(true)
              execute(async (api) => {
                const value = await api(editing ? 'editRoom' : 'create', { name, about, id })
                await media.refresh()
                if (editing) back()
                else {
                  reset('home')
                  go('invite', { id: value.id, created: true })
                }
              })
            }}
          >
            {editing ? t('Simpan', 'Save') : title}
          </Button>
        </main>
      </>
    )
  }
  if (page === 'join')
    return (
      <>
        <Header>{t('Gabung kanal', 'Join a channel')}</Header>
        <main>
          <label>
            {t('Kode undangan', 'Invite code')}
            <input
              maxLength={12}
              value={code}
              placeholder={t('Masukkan kode', 'Enter code')}
              onChange={(e) => {
                setCode(e.target.value.trim().toUpperCase())
                result(null)
              }}
            />
          </label>
          <small>{code.length}/12</small>
          <Button
            disabled={!code}
            onClick={() => execute(async (api) => result(await api('lookup', { code })))}
          >
            {t('Cari kanal', 'Find channel')}
          </Button>
          {found && (
            <article className="panel">
              <h2>{found.name}</h2>
              <p>{found.about}</p>
              <Button onClick={() => enter(found)}>{t('Buka', 'Open')}</Button>
            </article>
          )}
          {dialog}
        </main>
      </>
    )
  if (!room)
    return (
      <>
        <Header>Bemi</Header>
        <main className="center">
          <div className="mark">
            <Radio size={48} weight="fill" />
          </div>
          <h2>{t('Kanal ditutup.', 'Channel closed.')}</h2>
          <button className="link" onClick={() => reset('home')}>
            {t('Kanal saya', 'My channels')}
          </button>
        </main>
      </>
    )
  if (page === 'invite') {
    async function copy(text) {
      try {
        await navigator.clipboard.writeText(text)
        setCopied(text === room.code)
        toast(t('Disalin', 'Copied'))
      } catch {
        toast(text)
      }
    }
    return (
      <>
        <Header>{params.created ? t('Kanal dibuat', 'Channel created') : invite}</Header>
        <main className="center">
          <article className="panel">
            <small>{t('UNDANGAN KANAL PRIBADI', 'PRIVATE CHANNEL INVITE')}</small>
            <h2>{room.name}</h2>
            <h1>{room.code}</h1>
            <p>{t('Bagikan kode dengan teman.', 'Share this code with your friends.')}</p>
            <Button onClick={() => copy(room.code)}>
              {copied ? t('Kode disalin', 'Code copied') : t('Salin kode', 'Copy code')}
            </Button>
          </article>
          <Button className="white" onClick={() => copy('bemi://join?invite=' + room.code)}>
            {t('Salin tautan', 'Copy link')}
          </Button>
          <button className="link" onClick={() => enter(room)}>
            {joinLabel}
          </button>
          {dialog}
        </main>
      </>
    )
  }
  const members = room.members.filter(visible)
  const online = members.filter((p) => status.room === id && status.ids.includes(p.id))
  const peopleList = (
    <section className="list">
      {members.map((p) => (
        <Row key={p.id} photo={p} onClick={() => select(people.find((x) => x.id === p.id) || p)}>
          {p.name}
          <small>
            {room.online.includes(p.id) ? t('Mendengarkan', 'Listening now') : t('Anggota', 'Member')}
          </small>
        </Row>
      ))}
    </section>
  )
  const menu = person && (
    <Modal close={() => select(null)}>
      <h2>{person.name}</h2>
      <div className="center">
        <Avatar user={person} />
      </div>
      <Row onClick={() => go('person', { id: person.id, person })}>
        {t('Lihat profil', 'View profile')}
      </Row>
      <Row
        onClick={() =>
          execute(async (api) => {
            await api('relation', { id: person.id, kind: person.muted ? 'unmute' : 'mute' })
            select(null)
          })
        }
      >
        {person.muted ? t('Bunyikan', 'Unmute') : t('Bisukan', 'Mute')}
      </Row>
      <Row
        onClick={() => {
          open('block')
          select(null)
          setBlockId(person.id)
        }}
      >
        {t('Blokir', 'Block')}
      </Row>
      <Row onClick={() => go('report', { id: person.id })}>{report}</Row>
    </Modal>
  )
  const confirmation = modal && (
    <Modal close={() => open('')}>
      <h2>{modal === 'block' ? t('Blokir pengguna?', 'Block user?') : owner ? remove : leave}</h2>
      <Button
        className="danger"
        onClick={() =>
          execute(async (api) => {
            if (modal === 'block') {
              await api('relation', { id: blockId, kind: 'block' })
              open('')
              return
            }
            await api(owner ? 'removeRoom' : 'leave', { id })
            if (media.room === id) media.leave()
            reset('home')
          })
        }
      >
        {t('Konfirmasi', 'Confirm')}
      </Button>
    </Modal>
  )
  if (page === 'members' || page === 'details')
    return (
      <>
        <Header>
          {page === 'members' ? t('Siapa di sini', 'Who’s here') : t('Detail kanal', 'Channel details')}
        </Header>
        <main>
          {page === 'members' ? (
            <p>
              {room.name} · {room.online.filter((x) => x !== user.id).length} online
            </p>
          ) : (
            <>
              <div className="center">
                <h1>{digits(room.num)}</h1>
                <h2>{room.name}</h2>
                <p>{room.about}</p>
                <strong>
                  <LockKey />{' '}
                  {room.owner
                    ? t('Kanal pribadi', 'Private channel')
                    : t('Kanal publik', 'Public channel')}
                </strong>
              </div>
              <h3>
                {t('Anggota', 'People')} · {room.members.length}
              </h3>
            </>
          )}
          {peopleList}
          {page === 'details' && (
            <section className="list">
              {room.owner && <Row onClick={() => go('invite', { id })}>{invite}</Row>}
              {owner && (
                <>
                  <Row onClick={() => go('editRoom', room)}>{edit}</Row>
                  <Row onClick={() => execute((api) => api('rotate', { id }))}>
                    {t('Atur ulang kode', 'Reset invite code')}
                  </Row>
                </>
              )}
              <Row onClick={() => go('report', { room: id })}>{report}</Row>
              {room.joined && <Row onClick={() => open('remove')}>{owner ? remove : leave}</Row>}
            </section>
          )}
          {menu}
          {confirmation}
        </main>
      </>
    )
  if (room.owner && !members.length)
    return (
      <>
        <Header
          action={
            <button aria-label={report} onClick={() => go('report', { room: id })}>
              <Flag size={23} />
            </button>
          }
        >
          <button onClick={() => details(room)}>{room.name}</button>
        </Header>
        <main className="wide">
          <article className="panel emptyRoom">
            <div className="line">
              <b>{t('Pribadi', 'Private')}</b>
              <span>
                {!status.connected
                  ? t('Terputus', 'Disconnected')
                  : status.paused
                    ? t('Dijeda', 'Paused')
                    : t('Hanya kamu', 'Just you here')}
              </span>
              <h2>{digits(room.num)}</h2>
            </div>
            <div className="grid">
              <section>
                <Avatar user={user} />
                <b>{t('Kamu', 'You')}</b>
              </section>
              <section>
                <UserPlus size={32} />
                {t('Tempat untuk temanmu.', 'Saved you a spot.')}
              </section>
            </div>
            <h2>{t('Belum ada teman', 'No friends yet')}</h2>
            <p>{t('Bagikan kode untuk memulai.', 'Share your invite code to get started.')}</p>
            <Button onClick={() => go('invite', { id })}>{invite}</Button>
            <Row
              tail={t('Salin', 'Copy')}
              onClick={() =>
                navigator.clipboard
                  .writeText(room.code)
                  .then(() => toast(t('Disalin', 'Copied')))
                  .catch(() => toast(room.code))
              }
            >
              {room.code}
            </Row>
            <p>
              {t(
                'Mulai bicara ketika ada teman yang mendengarkan.',
                'Talk unlocks when a friend is listening.'
              )}
            </p>
          </article>
          <div className="line">
            <button onClick={() => media.pause()}>
              {status.paused ? t('Lanjut', 'Resume') : t('Jeda', 'Pause')}
            </button>
            <button
              onClick={() =>
                execute(async (api) => {
                  media.leave()
                  if (!room.owner) await api('leave', { id })
                  reset('home')
                })
              }
            >
              {leave}
            </button>
          </div>
        </main>
      </>
    )
  const talking = members.find((p) => p.id === status.speaker)
  const off = status.room !== id || !status.connected
  let title = t('Siap bicara', 'Ready to talk')
  if (!online.length) title = empty
  if (!status.joined) title = t('Menghubungkan…', 'Connecting…')
  if (status.micDenied) title = t('Mikrofon mati', 'Microphone off')
  if (talking) title = talking.name + ' ' + t('bicara', 'talking')
  if (status.taking) title = t('Menghubungkan…', 'Connecting…')
  if (status.talking) title = t('Mengudara', 'On air')
  if (status.paused) title = t('Dijeda', 'Paused')
  if (off) title = t('Terputus', 'Disconnected')
  return (
    <>
      <Header
        action={
          <div className="line">
            {!room.owner && (
              <button aria-label={t('Detail kanal', 'Channel details')} onClick={() => details(room)}>
                ⓘ
              </button>
            )}
            {room.owner && (
              <button aria-label={invite} onClick={() => go('invite', { id })}>
                <UserPlus size={23} />
              </button>
            )}
            <button aria-label={report} onClick={() => go('report', { room: id })}>
              <Flag size={23} />
            </button>
          </div>
        }
      >
        <button onClick={() => details(room)}>{room.name}</button>
      </Header>
      <main className="wide">
        <article className="panel room">
          <div className="line">
            <b>{room.owner ? t('Pribadi', 'Private') : t('Publik', 'Public')}</b>
            <span>{off ? '○' : status.joined ? t('● Terhubung', '● Connected') : '…'}</span>
            <h2>{digits(room.num)}</h2>
          </div>
          <div className="line">
            <span>● {online.length} online</span>
            <button onClick={() => go('members', { id })}>{all}</button>
          </div>
          {online.length ? (
            <Portraits people={online} />
          ) : (
            <div className="alone">
              <UserPlus size={36} />
              <p>{t('Kamu sendirian di sini', 'You’re here alone')}</p>
              {room.owner && (
                <button onClick={() => go('invite', { id })}>{t('Undang', 'Invite')}</button>
              )}
            </div>
          )}
          <h2>{title}</h2>
          {off ? (
            <Button onClick={() => media.enter(id)}>{t('Sambungkan', 'Reconnect')}</Button>
          ) : (
            <div className="line controls">
              <button aria-label={t('Stiker', 'Stickers')} onClick={() => go('stickers', { id })}>
                <Smiley size={30} />
              </button>
              <button
                className={'mic ' + (status.talking ? 'sending' : '')}
                disabled={status.paused || !status.joined || (!!talking && !status.talking)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  media.hold()
                }}
                onPointerUp={() => media.release()}
                onPointerCancel={() => media.release()}
                onLostPointerCapture={() => media.release()}
              >
                <Avatar user={user} />
                <Microphone weight="fill" size={46} />
                {status.paused
                  ? t('Dijeda', 'Paused')
                  : talking
                    ? t('Mendengarkan', 'Listening')
                    : status.talking
                      ? t('Kamu bicara', 'You’re talking')
                      : t('Tahan bicara', 'Hold to talk')}
              </button>
              <button
                aria-label={t('Efek suara', 'Voice effects')}
                onClick={() => go('effects', { id })}
              >
                <MagicWand size={30} />
              </button>
            </div>
          )}
          {status.sticker && <div className="floating">{Stickers[status.sticker]}</div>}
          <p>{t('Lepas untuk selesai', 'Release to finish')}</p>
        </article>
        <div className="line">
          <button onClick={() => media.pause()}>
            <PauseCircle size={20} /> {status.paused ? t('Lanjut', 'Resume') : t('Jeda', 'Pause')}
          </button>
          <button
            onClick={() =>
              execute(async (api) => {
                media.leave()
                if (!room.owner) await api('leave', { id })
                reset('home')
              })
            }
          >
            <SignOut size={20} /> {leave}
          </button>
        </div>
      </main>
    </>
  )
}
