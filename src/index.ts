import { Hono } from 'hono'
import { CSS } from './assets/styles'
import { CLIENT_JS } from './assets/client'
import { homePage } from './views/home'
import { browsePage, suggestJson, listJson } from './views/browse'
import { animePage } from './views/anime'
import { genresPage, seasonalPage, watchlistPage, aboutPage, notFoundPage, sitemap, ROBOTS, authPage, accountPage } from './views/pages'
import { kv, getUser, createUser, verifyUser, newSession, sessionUser, endSession, setSessionCookie, clearSessionCookie, saveUser } from './auth'
import { browseSeed, getSeedById, getSeedByIds, randomAnime } from './data'
import { liveAnime, liveEpisodes } from './jikan'
import { esc } from './views/layout'

const app = new Hono<{ Bindings: Record<string, string> }>()

/* ترويسات الأمان والأداء */
app.use('*', async (c, next) => {
  await next()
  c.res.headers.set('X-Content-Type-Options', 'nosniff')
  c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.res.headers.set('X-Frame-Options', 'SAMEORIGIN')
})

const ASSET_HEADERS = { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=604800' }

app.get('/styles.css', (c) => c.body(CSS, 200, ASSET_HEADERS))
app.get('/app.js', (c) => c.body(CLIENT_JS, 200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=604800' }))
app.get('/robots.txt', (c) => c.body(ROBOTS, 200, { 'content-type': 'text/plain; charset=utf-8' }))
app.get('/sitemap.xml', (c) => c.body(sitemap(new URL(c.req.url).host), 200, { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=86400' }))

/* ------------------------------ الصفحات ------------------------------ */
app.get('/', async (c) => {
  const html = await homePage()
  return c.html(html, 200, { 'cache-control': 'public, max-age=60, s-maxage=600' })
})

app.get('/browse', async (c) => c.html(await browsePage(new URL(c.req.url).searchParams)))
app.get('/search', (c) => c.redirect('/browse?' + new URL(c.req.url).searchParams.toString(), 301))
app.get('/seasonal', (c) => c.html(seasonalPage(new URL(c.req.url).searchParams)))
app.get('/genres', (c) => c.html(genresPage()))
app.get('/watchlist', (c) => c.html(watchlistPage()))
app.get('/about', (c) => c.html(aboutPage()))
app.get('/anime', (c) => c.redirect('/browse', 301))

app.get('/random', (c) => {
  const a = randomAnime()
  return c.redirect(a ? `/anime/${a.id}` : '/browse', 302)
})

app.get('/anime/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) return c.html(notFoundPage(), 404)
  const html = await animePage(id)
  if (!html) return c.html(notFoundPage(), 404, { 'cache-control': 'public, max-age=300' })
  return c.html(html, 200, { 'cache-control': 'public, max-age=300, s-maxage=3600' })
})

/* -------------------------------- الواجهة البرمجية -------------------------------- */
app.get('/api/suggest', (c) => {
  const q = (c.req.query('q') || '').trim()
  if (!q) return c.json({ items: [] })
  const res = browseSeed({ q, per: 8, sort: 'popularity' })
  return c.json(suggestJson(res.items), 200, { 'cache-control': 'public, max-age=300' })
})

app.get('/api/list', (c) => {
  const ids = (c.req.query('ids') || '')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isFinite(x) && x > 0)
    .slice(0, 60)
  return c.json(listJson(getSeedByIds(ids)), 200, { 'cache-control': 'public, max-age=300' })
})

app.get('/api/browse', (c) => {
  const p = new URL(c.req.url).searchParams
  const res = browseSeed({
    q: p.get('q') || '',
    type: p.get('type') || '',
    status: p.get('status') || '',
    genre: p.get('genre') || '',
    year: p.get('year') || '',
    season: p.get('season') || '',
    sort: p.get('sort') || 'popularity',
    page: Number(p.get('page') || 1) || 1,
    per: Math.min(Number(p.get('per') || 24) || 24, 48),
  })
  return c.json({ ...res, items: res.items }, 200, { 'cache-control': 'public, max-age=300' })
})

app.get('/api/anime/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isFinite(id)) return c.json({ error: 'invalid id' }, 400)
  const live = await liveAnime(id)
  const a = live || getSeedById(id)
  if (!a) return c.json({ error: 'not found' }, 404)
  return c.json(a, 200, { 'cache-control': 'public, max-age=3600' })
})

app.get('/api/health', (c) => c.json({ ok: true, ts: Date.now() }))


/* ------------------------------ الحسابات ------------------------------ */
const NO_KV = 'الحسابات تحتاج تهيئة مساحة KV على Cloudflare — راجع README.'

app.get('/register', (c) => c.html(authPage('register', '', kv(c) ? '' : NO_KV)))
app.get('/login', (c) => c.html(authPage('login', '', kv(c) ? '' : NO_KV)))

app.post('/register', async (c) => {
  if (!kv(c)) return c.html(authPage('register', NO_KV), 503)
  const b = await c.req.parseBody()
  const email = String(b.email || '').trim().toLowerCase()
  const name = String(b.name || '').trim()
  const pass = String(b.password || '')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.html(authPage('register', 'بريد إلكتروني غير صحيح.'), 400)
  if (pass.length < 6) return c.html(authPage('register', 'كلمة المرور قصيرة (6 أحرف على الأقل).'), 400)
  if (await getUser(c, email)) return c.html(authPage('register', 'هذا البريد مسجّل مسبقاً. سجّل الدخول.'), 400)
  await createUser(c, email, name, pass)
  setSessionCookie(c, await newSession(c, email))
  return c.redirect('/account', 303)
})

app.post('/login', async (c) => {
  if (!kv(c)) return c.html(authPage('login', NO_KV), 503)
  const b = await c.req.parseBody()
  const email = String(b.email || '').trim().toLowerCase()
  const pass = String(b.password || '')
  const u = await verifyUser(c, email, pass)
  if (!u) return c.html(authPage('login', 'البريد أو كلمة المرور غير صحيحة.'), 401)
  setSessionCookie(c, await newSession(c, email))
  return c.redirect('/account', 303)
})

app.post('/logout', async (c) => {
  await endSession(c)
  clearSessionCookie(c)
  return c.redirect('/', 303)
})

app.get('/account', async (c) => {
  const u = await sessionUser(c)
  if (!u) return c.redirect('/login', 303)
  const ids = [...(u.lists?.fav || []), ...(u.lists?.watching || []).map((x: any) => x.id), ...(u.lists?.planned || [])]
  const items = getSeedByIds(ids.slice(0, 60))
  const episodes = Object.keys(u.watched || {}).reduce((n, k) => n + ((u.watched[k] || []).length), 0)
  const hours = items.reduce((n, a) => n + ((a.episodes || 0) * 24) / 60, 0)
  return c.html(accountPage(u, {
    fav: (u.lists?.fav || []).length,
    watching: (u.lists?.watching || []).length,
    planned: (u.lists?.planned || []).length,
    episodes,
    hours,
  }, items))
})

app.get('/api/me', async (c) => {
  const u = await sessionUser(c)
  if (!u) return c.json({ ok: false })
  return c.json({ ok: true, name: u.name, email: u.email, lists: u.lists, watched: u.watched, ratings: u.ratings })
})

app.post('/api/sync', async (c) => {
  const u = await sessionUser(c)
  if (!u) return c.json({ ok: false, error: 'no-session' }, 401)
  let body: any = {}
  try { body = await c.req.json() } catch { return c.json({ ok: false, error: 'bad-json' }, 400) }
  if (body.lists) {
    u.lists = {
      fav: Array.isArray(body.lists.fav) ? body.lists.fav.slice(0, 2000) : u.lists.fav,
      watching: Array.isArray(body.lists.watching) ? body.lists.watching.slice(0, 2000) : u.lists.watching,
      planned: Array.isArray(body.lists.planned) ? body.lists.planned.slice(0, 2000) : u.lists.planned,
    }
  }
  if (body.watched && typeof body.watched === 'object') u.watched = body.watched
  if (body.ratings && typeof body.ratings === 'object') u.ratings = body.ratings
  await saveUser(c, u)
  return c.json({ ok: true, savedAt: Date.now() })
})

app.get('/api/episodes/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const page = Number(c.req.query('page') || 1) || 1
  if (!Number.isFinite(id)) return c.json({ items: [], hasNext: false }, 400)
  const r = await liveEpisodes(id, page)
  return c.json(r || { items: [], hasNext: false, offline: true }, 200, { 'cache-control': 'public, max-age=3600' })
})

app.notFound((c) => c.html(notFoundPage(), 404))

app.onError((err, c) => {
  console.error('worker error', err)
  return c.html(notFoundPage(), 500)
})

export default {
  fetch: app.fetch,
}

export { esc }

