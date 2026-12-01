import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Home, Journal, Article, People, Person, Memories, Memory, Search, About, NotFound } from './Public'
import { HeaderAd, readSiteCache } from './Ads'
import { Toasts, Fi, api, primeCache } from './lib'

const Login = lazy(() => import('./Admin').then(m => ({ default: m.Login })))
const Admin = lazy(() => import('./Admin').then(m => ({ default: m.Admin })))
const nav = [['/', 'প্রচ্ছদ', 'home'], ['/dinolipi', 'আমার দিনলিপি', 'book-open-cover'], ['/manush', 'জীবনের মানুষ', 'users'], ['/smriti', 'স্মৃতির অ্যালবাম', 'picture'], ['/about', 'আমার সম্পর্কে', 'info']]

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
      window.dispatchEvent(new Event('site-primed'))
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
    const fav = site?.favicon || site?.logo
    if (!fav) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link) }
    link.href = fav
  }, [site?.favicon, site?.logo])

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
          <HeaderAd site={site} />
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
