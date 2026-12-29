import React, { createContext, useContext } from 'react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
export const Context = createContext(null)
export const useApp = () => useContext(Context)
export const en = navigator.language.startsWith('en')
export const t = (id, english) => (en ? english : id)
document.documentElement.lang = en ? 'en' : 'id'
export const native = window.webkit?.messageHandlers?.bemi
export const bridge = async (action, data = {}) => {
  if (!native) throw Error('device')
  return native.postMessage({ action, ...data })
}
// iOS 从签名包读取静态素材，浏览器按原路径读取，用户上传内容保持原值。
export function asset(path) {
  if (!window.bemiAssets || !path.startsWith('/')) return path
  return window.bemiAssets[path] || path
}
export const storeKey = 'bemi.session'
export async function request(action, params = {}) {
  const response = await fetch('/api/' + action, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (sessionStorage.getItem(storeKey) || '')
    },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(15000)
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}
export function Button({ children, className = '', ...props }) {
  return (
    <button type="button" className={'primary ' + className} {...props}>
      {children}
    </button>
  )
}
export function Header({ children, action, back }) {
  const app = useApp()
  return (
    <header>
      <button className="icon" aria-label={t('Kembali', 'Back')} onClick={back || app.back}>
        <CaretLeft size={22} />
      </button>
      <h2>{children}</h2>
      {action || <span />}
    </header>
  )
}
export function Row({ children, onClick, tail, photo }) {
  return (
    <button className="row" onClick={onClick}>
      {photo && <Avatar user={photo} />}
      <b>{children}</b>
      {tail ?? (onClick && <CaretRight />)}
    </button>
  )
}
export function Avatar({ user }) {
  return user.avatar ? (
    <img className="avatar" loading="lazy" src={asset(user.avatar)} alt="" />
  ) : (
    <span className="avatar">{user.name?.slice(0, 2).toUpperCase() || '+'}</span>
  )
}
export function Modal({ children, close }) {
  return (
    <div className="shade" onClick={close}>
      <section role="dialog" aria-modal="true" className="sheet" onClick={(e) => e.stopPropagation()}>
        {children}
        <button className="link" onClick={close}>
          {t('Tutup', 'Close')}
        </button>
      </section>
    </div>
  )
}
export async function photo(file, size) {
  if (!file) return
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const ratio = Math.min(1, size / Math.max(image.width, image.height))
  canvas.width = image.width * ratio
  canvas.height = image.height * ratio
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.78)
}
