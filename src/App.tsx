import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Home, Journal, Article, People, Person, Memories, Memory, Search, About, NotFound } from './Public'
import { Toasts, Fi, api, peekCache, primeCache } from './lib'

const Login = lazy(() => import('./Admin').then(m => ({ default: m.Login })))
const Admin = lazy(() => import('./Admin').then(m => ({ default: m.Admin })))
const nav = [['/', 'প্রচ্ছদ', 'home'], ['/dinolipi', 'আমার দিনলিপি', 'book-open-cover'], ['/manush', 'জীবনের মানুষ', 'users'], ['/smriti', 'স্মৃতির অ্যালবাম', 'picture'], ['/about', 'আমার সম্পর্কে', 'info']]
const safeUrl = (u?: string) => u && /^(https?:\/\/|\/)/i.test(u.trim()) ? u.trim() : ''
const readSiteCache = () => {
  const c = peekCache('/site'); if (c) return c
  try { const raw = localStorage.getItem('tt_site'); return raw ? JSON.parse(raw) : undefined } catch { return undefined }
}
export const normalizeAds = (site: any): { image: string; link?: string; pos?: number }[] => {
  if (Array.isArray(site?.ads) && site.ads.length) return site.ads.filter((x: any) => x?.image)
  return site?.ad_image ? [{ image: site.ad_image, link: site.ad_link || '', pos: 50 }] : []
}

function AdBanner({ site }: { site: any }) {
  const ads = normalizeAds(site)
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setIdx(0)
    ads.forEach(a => {
      if (!a.image) return
      const im = new Image()
      im.onload = () => setLoaded(prev => (prev[a.image] ? prev : { ...prev, [a.image]: true }))
      im.src = a.image
      if (im.complete && im.naturalWidth > 0) setLoaded(prev => (prev[a.image] ? prev : { ...prev, [a.image]: true }))
    })
  }, [JSON.stringify(ads)])

  useEffect(() => {
    if (ads.length <= 1 || paused) return
    const id = setInterval(() => setIdx(i => (i + 1) % ads.length), 4500)
    return () => clearInterval(id)
  }, [ads.length, paused])

  if (site === undefined) return <div className="shimmer border border-line h-[64px] sm:h-[84px] md:h-[96px]" aria-label="বিজ্ঞাপন লোড হচ্ছে" />
  if (!ads.length) {
    return <Link to="/admin" className="border border-dashed border-line bg-off h-[64px] sm:h-[84px] md:h-[96px] px-3 text-center flex items-center justify-center gap-2 text-xs text-mute hover:border-red hover:text-red transition-colors"><Fi n="megaphone" /><span>বিজ্ঞাপনের স্থান — অ্যাডমিন থেকে ছবি যোগ করুন</span></Link>
  }

  const cur = ads[idx % ads.length]
  const curLoaded = cur ? Boolean(loaded[cur.image]) : true

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative border border-line bg-off overflow-hidden h-[64px] sm:h-[84px] md:h-[96px]"
    >
      {!curLoaded && <div className="shimmer absolute inset-0" />}
      {ads.map((ad, i) => {
        const active = i === (idx % ads.length)
        const href = safeUrl(ad.link)
        const img = (
          <img
            src={ad.image}
            alt={`বিজ্ঞাপন ${i + 1}`}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setLoaded(prev => (prev[ad.image] ? prev : { ...prev, [ad.image]: true }))}
            onError={() => setLoaded(prev => (prev[ad.image] ? prev : { ...prev, [ad.image]: true }))}
            style={{ objectPosition: `50% ${typeof ad.pos === 'number' ? ad.pos : 50}%` }}
            className="w-full h-full object-cover"
          />
        )
        const cls = 'absolute inset-0 transition-opacity duration-700 ease-in-out ' + (active && loaded[ad.image] !== false ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none')
        return href
          ? <a key={ad.image + i} href={href} target="_blank" rel="noopener noreferrer" aria-hidden={!active} tabIndex={active ? 0 : -1} className={cls}>{img}</a>
          : <div key={ad.image + i} aria-hidden={!active} className={cls}>{img}</div>
      })}
      <span className="absolute top-1 right-1 z-20 pointer-events-none bg-white/85 text-[10px] text-mute px-1.5 py-0.5 leading-none">বিজ্ঞাপন</span>
      {ads.length > 1 && (
        <div className="absolute bottom-1.5 right-1.5 z-20 flex items-center gap-1 bg-black/35 px-1.5 py-1 rounded-full">
          {ads.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`বিজ্ঞাপন ${i + 1}`}
              onClick={() => setIdx(i)}
              className={'h-1.5 rounded-full transition-all ' + (i === (idx % ads.length) ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85')}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function Layout() {
  const [o, setO] = useState(false); const [s, setS] = useState(false)
  const [site, setSite] = useState<any>(() => readSiteCache())
  const go = useNavigate()

  useEffect(() => {
    const applySite = (d: any) => {
      const val = d || {}
      setSite(val)
      primeCache('/site', val)
      try { localStorage.setItem('tt_site', JSON.stringify(val)) } catch { }
    }
    const ld = (force = false) => api('/site', force ? { force: true } : {}).then(applySite).catch(() => setSite((prev: any) => prev ?? {}))
    if (location.pathname !== '/') ld(false)
    else if (!site) ld(false)
    const onPrimed = () => { const c = readSiteCache(); if (c) setSite(c) }
    const onUpdated = () => ld(true)
    window.addEventListener('site-primed', onPrimed)
    window.addEventListener('site-updated', onUpdated)
    return () => { window.removeEventListener('site-primed', onPrimed); window.removeEventListener('site-updated', onUpdated) }
  }, [])

  useEffect(() => {
    if (!site?.logo) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link) }
    link.href = site.logo
  }, [site?.logo])

  const d = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const lk = ({ isActive }: any) => 'inline-flex items-center gap-1.5 py-2 px-1 border-b-2 ' + (isActive ? 'border-red text-red' : 'border-transparent')

  return <div>
    <header className="max-w-6xl mx-auto px-4">
      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-mute py-2 border-b border-line"><span className="inline-flex items-center gap-1.5"><Fi n="calendar-day" />{d}</span><Link to="/admin" className="hover:text-red inline-flex items-center gap-1.5"><Fi n="user-lock" />প্রশাসক প্রবেশ</Link></div>
      <div className="py-4 border-b-4 border-double border-ink flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="text-left">
          {site?.logo ? (
            site.logo_mode === 'replace' ? (
              <Link to="/" className="inline-block">
                <h1 className="sr-only">দ্য তালুকদার টাইমস</h1>
                <img src={site.logo} alt="দ্য তালুকদার টাইমস" fetchPriority="high" decoding="async" className="h-14 sm:h-20 md:h-24 w-auto max-w-[300px] sm:max-w-[440px] object-contain" />
              </Link>
            ) : (
              <Link to="/" className="inline-flex items-center gap-3 sm:gap-4">
                <img src={site.logo} alt="" fetchPriority="high" decoding="async" className="h-11 sm:h-14 md:h-16 w-auto max-w-[120px] object-contain shrink-0" />
                <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-red leading-tight">দ্য তালুকদার টাইমস</h1>
              </Link>
            )
          ) : (
            <Link to="/"><h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-red leading-tight">দ্য তালুকদার টাইমস</h1></Link>
          )}
          <p className="text-mute mt-2.5 sm:mt-3 text-sm sm:text-base">{site?.subheading || 'আমার জীবন, আমার গল্প, আমার স্মৃতি'}</p>
        </div>
        <div className="w-full md:w-[420px] lg:w-[500px] shrink-0">
          <AdBanner site={site} />
        </div>
      </div>
      <div className="flex items-center justify-between border-b border-line">
        <nav className="hidden md:flex flex-wrap gap-6 text-lg">{nav.map(([t, l, ic]) => <NavLink key={t} to={t} end={t === '/'} className={lk}><Fi n={ic} c="text-sm" />{l}</NavLink>)}</nav>
        <button className="md:hidden py-2 inline-flex items-center gap-1.5" aria-label="মেনু" onClick={() => setO(!o)}><Fi n={o ? 'cross-small' : 'menu-burger'} />মেনু</button>
        <button className="py-2 inline-flex items-center gap-1.5" aria-label="খুঁজুন" onClick={() => setS(!s)}><Fi n="search" />খুঁজুন</button>
      </div>
      {o && <nav className="md:hidden py-2 border-b border-line flex flex-col">{nav.map(([t, l, ic]) => <NavLink key={t} to={t} end={t === '/'} className={lk} onClick={() => setO(false)}><Fi n={ic} c="text-sm" />{l}</NavLink>)}</nav>}
      {s && <form className="py-3 flex gap-2" onSubmit={e => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem('q') as HTMLInputElement).value; go('/search?q=' + encodeURIComponent(v)); setS(false) }}><input name="q" autoFocus className="inp min-w-0 flex-1" placeholder="লেখা, মানুষ বা স্মৃতি খুঁজুন…" /><button className="btn inline-flex items-center gap-1.5 shrink-0"><Fi n="search" />খুঁজুন</button></form>}
    </header>
    <main className="max-w-6xl mx-auto px-4 min-h-[60vh]"><Outlet /></main>
    <footer className="max-w-6xl mx-auto px-4 mt-16 py-6 border-t-2 border-ink text-sm text-mute flex flex-wrap justify-between gap-3">
      <span>© দ্য তালুকদার টাইমস — সর্বস্বত্ব সংরক্ষিত</span><span className="flex flex-wrap gap-x-4 gap-y-2">{nav.map(([t, l]) => <Link key={t} to={t}>{l}</Link>)}</span></footer>
  </div>
}
export default function App() {
  return <BrowserRouter><Toasts /><Suspense fallback={<div className="max-w-6xl mx-auto p-8"><div className="shimmer h-8 w-48 mb-4" /><div className="shimmer h-40 w-full" /></div>}><Routes>
    <Route element={<Layout />}><Route index element={<Home />} /><Route path="dinolipi" element={<Journal />} /><Route path="dinolipi/:slug" element={<Article />} />
      <Route path="manush" element={<People />} /><Route path="manush/:slug" element={<Person />} /><Route path="smriti" element={<Memories />} /><Route path="smriti/:slug" element={<Memory />} />
      <Route path="search" element={<Search />} /><Route path="about" element={<About />} /><Route path="*" element={<NotFound />} /></Route>
    <Route path="admin/login" element={<Login />} /><Route path="admin" element={<Admin />} /></Routes></Suspense></BrowserRouter>
}
