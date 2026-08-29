import { Hono } from 'hono'
import { CSS } from './assets/styles'
import { CLIENT_JS } from './assets/client'
import { homePage } from './views/home'
import { browsePage, suggestJson, listJson } from './views/browse'
import { animePage } from './views/anime'
import { genresPage, seasonalPage, watchlistPage, aboutPage, notFoundPage, sitemap, ROBOTS } from './views/pages'
import { browseSeed, getSeedById, getSeedByIds, randomAnime } from './data'
import { liveAnime } from './jikan'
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

app.notFound((c) => c.html(notFoundPage(), 404))

app.onError((err, c) => {
  console.error('worker error', err)
  return c.html(notFoundPage(), 500)
})

export default {
  fetch: app.fetch,
}

export { esc }

