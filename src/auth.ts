/**
 * حسابات المستخدمين — محفوظة في Cloudflare KV.
 * إن لم تكن مساحة KV مهيّأة، تعمل كل الصفحات بدون حسابات (بدون أعطال).
 */
import type { Context } from 'hono'

export interface UserList {
  fav: number[]
  watching: { id: number; ep: number }[]
  planned: number[]
}
export interface User {
  email: string
  name: string
  pass: string
  salt: string
  created: string
  lists: UserList
  watched: Record<string, number[]>
  ratings: Record<string, number>
}

const enc = new TextEncoder()
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=+$/, '')

async function pbkdf2(pw: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 60000, hash: 'SHA-256' },
    key,
    256
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

export function kv(c: Context): KVNamespace | null {
  const b = c.env as any
  return b && b.USERS ? (b.USERS as KVNamespace) : null
}

export function randomToken(): string {
  const a = new Uint8Array(24)
  crypto.getRandomValues(a)
  return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, '')
}

export async function getUser(c: Context, email: string): Promise<User | null> {
  const k = kv(c)
  if (!k) return null
  const raw = await k.get('user:' + email.toLowerCase())
  return raw ? (JSON.parse(raw) as User) : null
}

export async function createUser(c: Context, email: string, name: string, password: string): Promise<User> {
  const k = kv(c)!
  const salt = randomToken().slice(0, 12)
  const pass = await pbkdf2(password, salt)
  const user: User = {
    email: email.toLowerCase(),
    name: name || email.split('@')[0],
    pass,
    salt,
    created: new Date().toISOString(),
    lists: { fav: [], watching: [], planned: [] },
    watched: {},
    ratings: {},
  }
  await k.put('user:' + user.email, JSON.stringify(user))
  return user
}

export async function verifyUser(c: Context, email: string, password: string): Promise<User | null> {
  const u = await getUser(c, email)
  if (!u) return null
  const h = await pbkdf2(password, u.salt)
  return h === u.pass ? u : null
}

export async function saveUser(c: Context, u: User): Promise<void> {
  const k = kv(c)
  if (k) await k.put('user:' + u.email, JSON.stringify(u))
}

export async function newSession(c: Context, email: string): Promise<string> {
  const k = kv(c)!
  const token = randomToken()
  await k.put('sess:' + token, JSON.stringify({ email: email.toLowerCase(), exp: Date.now() + 86400000 * 30 }), {
    expirationTtl: 86400 * 30,
  })
  return token
}

export async function sessionUser(c: Context): Promise<User | null> {
  const k = kv(c)
  if (!k) return null
  const cookie = c.req.header('cookie') || ''
  const m = /(?:^|;\s*)traikatr_sid=([^;]+)/.exec(cookie)
  if (!m) return null
  const s = await k.get('sess:' + m[1])
  if (!s) return null
  try {
    const d = JSON.parse(s)
    if (!d.exp || d.exp < Date.now()) return null
    return await getUser(c, d.email)
  } catch {
    return null
  }
}

export async function endSession(c: Context): Promise<void> {
  const k = kv(c)
  if (!k) return
  const cookie = c.req.header('cookie') || ''
  const m = /(?:^|;\s*)traikatr_sid=([^;]+)/.exec(cookie)
  if (m) await k.delete('sess:' + m[1])
}

export function setSessionCookie(c: Context, token: string): void {
  c.header(
    'Set-Cookie',
    `traikatr_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${86400 * 30}${c.req.url.startsWith('https') ? '; Secure' : ''}`
  )
}

export function clearSessionCookie(c: Context): void {
  c.header('Set-Cookie', 'traikatr_sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
}

export { b64 }
