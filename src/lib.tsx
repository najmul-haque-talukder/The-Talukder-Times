import { useEffect, useState } from 'react'
import DOMPurify from 'dompurify'
const mem = new Map<string, any>(), inflight = new Map<string, Promise<any>>()
export const peekCache = (p: string) => mem.get(p)
export async function api(p: string, o: any = {}) {
    const m = (o.method || 'GET').toUpperCase(), isPubGet = m === 'GET' && !p.startsWith('/admin') && !p.startsWith('/auth')
    if (!isPubGet && m !== 'GET') mem.clear()
    if (isPubGet && inflight.has(p)) return inflight.get(p)
    const t = localStorage.getItem('tk'), fd = o.body instanceof FormData
    const req = fetch('/api' + p, { method: m, headers: { ...(o.body && !fd ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: o.body ? (fd ? o.body : JSON.stringify(o.body)) : undefined })
        .then(async r => {
            if (r.status === 404) { if (isPubGet) mem.set(p, null); return null }
            const j = await r.json().catch(() => null)
            if (!r.ok) throw new Error(j?.error || 'ত্রুটি হয়েছে')
            if (isPubGet) mem.set(p, j)
            return j
        })
        .finally(() => { if (isPubGet) inflight.delete(p) })
    if (isPubGet) inflight.set(p, req)
    return req
}
export const dt = (s?: string | null) => s ? new Date(s).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }) : ''
export const L = (p: string, s: string) => `${p}/${encodeURIComponent(s)}`
export const cl = (s: string) => s.replace(/[,()%*]/g, ' ').trim()
export const slugify = (s: string) => (s.trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{M}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'x') + '-' + Date.now().toString(36)
async function toWebp(file: File): Promise<File> {
    if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
    try {
        const url = URL.createObjectURL(file)
        const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
        URL.revokeObjectURL(url)
        const max = 1600, scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale))
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h
        const ctx = cv.getContext('2d'); if (!ctx) return file
        ctx.drawImage(img, 0, 0, w, h)
        const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/webp', 0.82))
        if (!blob || (file.type === 'image/webp' && blob.size >= file.size)) return file
        const name = file.name.replace(/\.[^.]+$/, '') + '.webp'
        return new File([blob], name, { type: 'image/webp' })
    } catch { return file }
}
export async function up(f: File) { const wf = await toWebp(f); const fd = new FormData(); fd.append('file', wf); return (await api('/admin/upload', { method: 'POST', body: fd })).url }
export function renderRichText(raw?: string | null) {
    const tags: string[] = []
    let s = (raw || '').replace(/\r\n/g, '\n').replace(/<[^>]+>/g, m => `\u0000T${tags.push(m) - 1}\u0000`)
    s = s.replace(/^###[ \t]+(.+)$/gm, '<h3>$1</h3>')
        .replace(/^##[ \t]+(.+)$/gm, '<h2>$1</h2>')
        .replace(/^#[ \t]+(.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/==(.+?)==/g, '<mark>$1</mark>')
        .replace(/__(.+?)__/g, '<u>$1</u>')
        .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
    s = s.replace(/\u0000T(\d+)\u0000/g, (_, i) => tags[Number(i)])
    return DOMPurify.sanitize(s)
}
export function useQ(f: () => any, d: any[], key?: string) {
    const [v, s] = useState<any>(() => (key && mem.has(key) ? mem.get(key) : undefined))
    useEffect(() => {
        let ok = true
        if (!key || !mem.has(key)) s(undefined)
        Promise.resolve(f()).then((r: any) => ok && s(r)).catch(() => ok && s(prev => (prev !== undefined ? prev : null)))
        return () => { ok = false }
    }, d)
    return v
}
export const toast = (m: string) => window.dispatchEvent(new CustomEvent('t', { detail: m }))
export const Fi = ({ n, c = '' }: { n: string; c?: string }) => <i className={`fi fi-rr-${n} ${c}`} aria-hidden="true" />
export function Toasts() { const [m, s] = useState(''); useEffect(() => { let tm: any; const h = (e: any) => { s(e.detail); clearTimeout(tm); tm = setTimeout(() => s(''), 3500) }; window.addEventListener('t', h); return () => { clearTimeout(tm); window.removeEventListener('t', h) } }, []); return m ? <div role="status" className="fixed bottom-4 right-4 bg-ink text-white px-4 py-2 z-50">{m}</div> : null }
