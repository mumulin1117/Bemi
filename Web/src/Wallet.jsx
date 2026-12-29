import React, { useState, useEffect, useRef } from 'react'
import { ClockCounterClockwise } from '@phosphor-icons/react'
import { t, useApp, Button, Modal, Header, Row, bridge, native, en, asset } from './common'
export const Stickers = {
  laugh: '😂',
  clap: '👏',
  heart: '💜',
  wow: '🤩',
  party: '🎉',
  hello: '👋',
  cool: '😎',
  fire: '🔥',
  cry: '😭',
  sleep: '😴',
  kiss: '😘',
  oops: '🙈'
}
const stickerTitles = [
  t('Tertawa', 'Ha-ha!'),
  t('Keren', 'Nice!'),
  t('Suka', 'Love it'),
  'Wow!',
  t('Pesta', 'Party'),
  t('Hai', 'Hey!'),
  t('Santai', 'So cool'),
  t('Semangat', 'On fire!'),
  t('Sedih', 'Nooo!'),
  t('Mengantuk', 'Sleepy'),
  t('Cium', 'Mwah!'),
  t('Aduh', 'Oops!')
]
const titles = [
  t('Asli', 'Original'),
  'Robot',
  t('Radio retro', 'Retro Radio'),
  t('Angkasa', 'Space'),
  t('Tupai', 'Chipmunk'),
  t('Raksasa', 'Giant'),
  t('Hantu', 'Ghost'),
  t('Bawah air', 'Underwater')
]
const descriptions = [
  t('Alami & jernih', 'Natural & clear'),
  t('Logam berdenyut', 'Metallic & pulsing'),
  t('Hangat & berderak', 'Warm & crackly'),
  t('Gema berputar', 'Wide, swirling echoes'),
  t('Cerah & tinggi', 'Bright & high-pitched'),
  t('Dalam & bergemuruh', 'Deep & rumbling'),
  t('Gema misterius', 'Airy, haunting echo'),
  t('Redup & bergelembung', 'Muffled & bubbling')
]
const names = {
  qa: t('Saldo uji', 'Test balance'),
  effect: t('Efek suara', 'Voice effects'),
  sticker: t('Stiker suara', 'Sound stickers'),
  topup: t('Isi ulang', 'Top up')
}
export default function Wallet() {
  const { state, params, go, page, execute, status, busy, back, toast, error } = useApp()
  const [selection, select] = useState(0)
  const [modal, open] = useState('')
  const [playing, play] = useState('')
  const [prices, setPrices] = useState({})
  const player = useRef()
  const effect = page === 'effects'
  const pack = state.packs[selection]
  const items = effect ? state.effects : state.stickers
  const name = items[selection]
  const active = effect && state.passes.find((p) => p.effect === name && p.until > Date.now())
  const price = effect ? (selection === 0 || active ? 0 : 20) : 5
  const history = t('Riwayat koin', 'Coin activity')
  const currency = new Intl.NumberFormat(en ? 'en-US' : 'id-ID', { style: 'currency', currency: 'USD' })
  const balance = (
    <h2>
      <img className="gem" src={asset('/images/purple-diamond.png')} alt="" /> {state.balance}
    </h2>
  )
  useEffect(() => {
    if (page === 'coins' && native)
      bridge('products', { ids: state.packs.map((x) => x[0]) })
        .then(setPrices)
        .catch(() => error('store'))
    return () => player.current?.pause()
  }, [])
  if (page === 'history')
    return (
      <>
        <Header>{history}</Header>
        <main>
          {!state.ledger.length && (
            <div className="center">
              <div className="mark">
                <img src={asset('/images/purple-diamond.png')} width="54" alt="" />
              </div>
              <h2>{t('Belum ada transaksi', 'No activity yet')}</h2>
              <p>
                {t(
                  'Isi ulang dan belanja koin akan muncul di sini.',
                  'Top-ups and purchases will appear here.'
                )}
              </p>
              <Button onClick={back}>{names.topup}</Button>
            </div>
          )}
          <section className="list">
            {state.ledger.map((x, i) => (
              <Row
                key={i}
                tail={
                  <b>
                    {x.amount > 0 ? '+' : ''}
                    {x.amount}
                  </b>
                }
              >
                {names[x.kind]}
                <small>{new Date(x.at).toLocaleString(en ? 'en' : 'id')}</small>
              </Row>
            ))}
          </section>
        </main>
      </>
    )
  if (page === 'coins')
    return (
      <>
        <Header
          action={
            <button aria-label={history} onClick={() => go('history')}>
              <ClockCounterClockwise size={25} />
            </button>
          }
        >
          {t('Koin saya', 'My coins')}
        </Header>
        <main className="center">
          <div className="panel line coinSummary">
            <div>
              {t('Koin tersedia', 'Available coins')}
              <h1>{state.balance}</h1>
            </div>
            <img src={asset('/images/purple-diamond.png')} width="88" alt="" />
          </div>
          <div className="line">
            <h2>{t('Pilih paket', 'Pick your pack')}</h2>
            <small>{!native && 'USD'}</small>
          </div>
          <div className="grid packs">
            {state.packs.map(([id, n, price], i) => (
              <button key={id} className={i === selection ? 'selected' : ''} onClick={() => select(i)}>
                <img src={asset('/images/purple-diamond.png')} alt="" />
                <h2>{n.toLocaleString(en ? 'en' : 'id')}</h2>
                {prices[id] || currency.format(price)}
              </button>
            ))}
          </div>
          <Button onClick={() => open('buy')}>{names.topup}</Button>
          <button
            className="link"
            onClick={() =>
              execute(async () => {
                await bridge('restore')
                toast(t('Pemulihan selesai', 'Restore completed'))
              })
            }
          >
            {t('Pulihkan pembelian', 'Restore purchases')}
          </button>
          {modal && (
            <Modal close={() => open('')}>
              {modal === 'success' ? (
                <>
                  <h2>{t('Berhasil!', 'Top-up successful!')}</h2>
                  <div className="panel">
                    <img src={asset('/images/purple-diamond.png')} width="88" alt="" />
                    <h1>+{pack[1]}</h1>
                    <p>
                      {t('Saldo baru', 'New balance')} · {state.balance}
                    </p>
                  </div>
                  <Button onClick={() => open('')}>{t('Selesai', 'Done')}</Button>
                </>
              ) : (
                <>
                  <h2>{t('Konfirmasi isi ulang', 'Confirm top-up')}</h2>
                  <div className="row">
                    <img src={asset('/images/purple-diamond.png')} width="48" alt="" />
                    <h2>
                      {pack[1]} {t('koin', 'coins')}
                    </h2>
                  </div>
                  <p>
                    {t('Harga', 'Price')} · {prices[pack[0]] || currency.format(pack[2])}
                  </p>
                  <Button
                    onClick={() =>
                      execute(async () => {
                        const result = await bridge('buy', { id: pack[0], uid: state.user.id })
                        if (result.verified === true) open('success')
                        else error('receipt')
                      })
                    }
                  >
                    {t('Konfirmasi', 'Confirm')} {prices[pack[0]] || currency.format(pack[2])}
                  </Button>
                </>
              )}
            </Modal>
          )}
        </main>
      </>
    )
  function listen(item) {
    player.current?.pause()
    if (playing === item) {
      play('')
      return
    }
    const audio = (player.current = new Audio(
      asset('/audio/' + (effect ? 'voice-' : 'sticker-') + item + (effect ? '.mp3' : '.wav'))
    ))
    audio.onended = () => play('')
    play(item)
    audio.play().catch(() => {
      play('')
      error('play')
    })
  }
  function spend() {
    execute(async (api) => {
      await api('spend', {
        kind: effect ? 'effect' : 'sticker',
        room: params.id,
        name,
        key: crypto.randomUUID()
      })
      back()
    })
  }
  return (
    <>
      <Header>{effect ? names.effect : names.sticker}</Header>
      <main>
        {balance}
        <div className="grid sounds">
          {items.map((item, i) => (
            <section key={item} className={selection === i ? 'selected' : ''}>
              <button onClick={() => select(i)}>
                {effect ? (
                  <>
                    <img alt="" src={asset('/images/voice-effects/' + item + '.svg')} />
                    {titles[i]}
                    <small>{descriptions[i]}</small>
                    <small>{i ? '20 · 30 min' : t('Gratis', 'Free')}</small>
                  </>
                ) : (
                  <>
                    <span>{Stickers[item]}</span>
                    <b>{stickerTitles[i]}</b>
                    <small>♦ 5</small>
                  </>
                )}
              </button>
              <button
                aria-label={playing === item ? t('Berhenti', 'Stop') : t('Dengar', 'Listen')}
                onClick={() => listen(item)}
              >
                {playing === item ? '■' : t('Dengar', 'Listen')}
              </button>
            </section>
          ))}
        </div>
        {active && (
          <p>
            {t('Aktif sampai', 'Active until')}{' '}
            {new Date(active.until).toLocaleTimeString(en ? 'en' : 'id')}
          </p>
        )}
        {!effect && status.paused && (
          <p role="alert">
            {t('Lanjutkan mendengarkan untuk mengirim stiker.', 'Resume listening to send a sticker.')}
          </p>
        )}
        <Button
          disabled={busy || (!effect && status.paused)}
          onClick={() => {
            if (price > state.balance) return open('coins')
            if (effect && price) return open('confirm')
            spend()
          }}
        >
          {effect ? t('Gunakan', 'Use') : busy ? t('Mengirim…', 'Sending…') : t('Kirim', 'Send')}{' '}
          {price > 0 && price + ' ♦'}
        </Button>
        {modal && (
          <Modal close={() => open('')}>
            {modal === 'coins' ? (
              <>
                <h2>{t('Koin tidak cukup', 'Not enough coins')}</h2>
                <Button onClick={() => go('coins')}>{names.topup}</Button>
              </>
            ) : (
              <>
                <h2>{t('Konfirmasi efek', 'Confirm effect')}</h2>
                <div className="effectSummary center">
                  <img width="98" src={asset('/images/voice-effects/' + name + '.svg')} alt="" />
                  <h2>{titles[selection]}</h2>
                  <p>♦ 20 · 30 min</p>
                  <div className="line">
                    {t('Saldo', 'Your balance')}
                    <b>
                      {state.balance} → {state.balance - price}
                    </b>
                  </div>
                </div>
                <Button onClick={spend}>{t('Beli', 'Buy')} · 20 ♦ / 30 min</Button>
              </>
            )}
          </Modal>
        )}
      </main>
    </>
  )
}
