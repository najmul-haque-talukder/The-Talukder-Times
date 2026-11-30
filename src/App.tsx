import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Home, Journal, Article, People, Person, Memories, Memory, Search, About, NotFound } from './Public'
import { Toasts, Fi, api } from './lib'
const Login = lazy(() => import('./Admin').then(m => ({ default: m.Login })))
const Admin = lazy(() => import('./Admin').then(m => ({ default: m.Admin })))
const nav = [['/', 'প্রচ্ছদ', 'home'], ['/dinolipi', 'আমার দিনলিপি', 'book-open-cover'], ['/manush', 'জীবনের মানুষ', 'users'], ['/smriti', 'স্মৃতির অ্যালবাম', 'picture'], ['/about', 'আমার সম্পর্কে', 'info']]
const safeUrl = (u?: string) => u && /^(https?:\/\/|\/)/i.test(u.trim()) ? u.trim() : ''
const readSiteCache = () => { try { const raw = localStorage.getItem('tt_site'); return raw ? JSON.parse(raw) : undefined } catch { return undefined } }
function Layout() {
  const [o, setO] = useState(false); const [s, setS] = useState(false)
  const [site, setSite] = useState<any>(() => readSiteCache())
  const [adLoaded, setAdLoaded] = useState(false)
  const adRef = useRef<HTMLImageElement>(null)
  const go = useNavigate()
  useEffect(() => {
    const ld = () => api('/site').then(d => {
      const val = d || {}
      setSite(val)
      try { localStorage.setItem('tt_site', JSON.stringify(val)) } catch { }
    }).catch(() => setSite((prev: any) => prev ?? {}))
    ld(); window.addEventListener('site-updated', ld); return () => window.removeEventListener('site-updated', ld)
  }, [])
  useEffect(() => { setAdLoaded(Boolean(adRef.current?.complete && adRef.current?.naturalWidth > 0)) }, [site?.ad_image])
  const d = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const lk = ({ isActive }: any) => 'inline-flex items-center gap-1.5 py-2 px-1 border-b-2 ' + (isActive ? 'border-red text-red' : 'border-transparent')
  const adHref = safeUrl(site?.ad_link)
  const adBox = site === undefined
    ? <div className="shimmer border border-line h-[64px] sm:h-[84px] md:h-[96px]" aria-label="বিজ্ঞাপন লোড হচ্ছে" />
    : site?.ad_image
      ? <div className="relative border border-line bg-off overflow-hidden h-[64px] sm:h-[84px] md:h-[96px]">
          {!adLoaded && <div className="shimmer absolute inset-0" />}
          <img ref={adRef} src={site.ad_image} alt="বিজ্ঞাপন" fetchPriority="high" decoding="async" onLoad={() => setAdLoaded(true)} onError={() => setAdLoaded(true)} className={'w-full h-full object-cover transition-opacity duration-300 ' + (adLoaded ? 'opacity-100' : 'opacity-0')} />
          <span className="absolute top-1 right-1 bg-white/85 text-[10px] text-mute px-1.5 py-0.5 leading-none">বিজ্ঞাপন</span>
        </div>
      : <Link to="/admin" className="border border-dashed border-line bg-off h-[64px] sm:h-[84px] md:h-[96px] px-3 text-center flex items-center justify-center gap-2 text-xs text-mute hover:border-red hover:text-red transition-colors"><Fi n="megaphone" /><span>বিজ্ঞাপনের স্থান — অ্যাডমিন থেকে ছবি যোগ করুন</span></Link>
  return <div>
    <header className="max-w-6xl mx-auto px-4">
      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-mute py-2 border-b border-line"><span className="inline-flex items-center gap-1.5"><Fi n="calendar-day" />{d}</span><Link to="/admin" className="hover:text-red inline-flex items-center gap-1.5"><Fi n="user-lock" />প্রশাসক প্রবেশ</Link></div>
      <div className="py-4 border-b-4 border-double border-ink flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="text-left">
          <Link to="/"><h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-red leading-tight">দ্য তালুকদার টাইমস</h1></Link>
          <p className="text-mute mt-2.5 sm:mt-3 text-sm sm:text-base">{site?.subheading || 'আমার জীবন, আমার গল্প, আমার স্মৃতি'}</p>
        </div>
        <div className="w-full md:w-[420px] lg:w-[500px] shrink-0">
          {site?.ad_image && adHref ? <a href={adHref} target="_blank" rel="noopener noreferrer" className="block">{adBox}</a> : adBox}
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
