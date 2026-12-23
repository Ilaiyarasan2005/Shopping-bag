import { useState } from 'react'
import { Link, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { CATEGORIES, SHOP_NAME, whatsappUrl } from '../lib/utils'
import { ChatIcon } from './icons'
<<<<<<< HEAD
import { useCart } from '../lib/cart'
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3

export default function Layout() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
<<<<<<< HEAD
  const bagItems = useCart()
  const bagCount = bagItems.reduce((n, i) => n + i.quantity, 0)
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3

  // Live search: results update while typing. Keeps the current category filter.
  function goSearch(value) {
    const next = new URLSearchParams(params)
    const term = value.trim()
    if (term) next.set('q', term)
    else next.delete('q')
    const search = next.toString()
    navigate({ pathname: '/', search: search ? `?${search}` : '' }, { replace: true })
  }

  function onSearch(e) {
    e.preventDefault()
    goSearch(q)
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-brand-ink font-sans">

      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 pt-4 pb-4">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-brand-ink text-white font-extrabold text-xl flex items-center justify-center shrink-0">S</span>
              <span className="text-xl font-bold tracking-tight truncate">{SHOP_NAME}</span>
            </Link>
<<<<<<< HEAD
            <div className="flex items-center gap-2 shrink-0">
              <Link to="/bag" aria-label="Bag" className="relative p-2 rounded-full hover:bg-slate-100">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinejoin="round" d="M5 8h14l-1 12H6L5 8z" />
                  <path strokeLinecap="round" d="M9 8V6a3 3 0 016 0v2" />
                </svg>
                {bagCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-amber-400 text-slate-900 text-[11px] font-extrabold min-w-[1.25rem] h-5 px-1 rounded-full flex items-center justify-center">
                    {bagCount}
                  </span>
                )}
              </Link>
              <a
                href={whatsappUrl('Hello, I have a question')}
                target="_blank"
                rel="noreferrer"
                className="bg-brand-ink text-white font-semibold px-5 py-2.5 rounded-full text-sm"
              >
                WhatsApp
              </a>
            </div>
=======
            <a
              href={whatsappUrl('Hello, I have a question')}
              target="_blank"
              rel="noreferrer"
              className="bg-brand-ink text-white font-semibold px-5 py-2.5 rounded-full text-sm shrink-0"
            >
              WhatsApp
            </a>
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
          </div>

          <form onSubmit={onSearch} className="mt-4">
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); goSearch(e.target.value) }}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-slate-400"
            />
          </form>
        </div>
      </header>

      <main className="flex-1 w-full">
        <Outlet />
      </main>

      <footer className="bg-brand-ink text-white mt-16">
        <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <p className="text-2xl font-extrabold"><span className="text-brand-gold">S</span> {SHOP_NAME}</p>
            <p className="text-white/70 mt-3">Smart Shopping. Better Prices.</p>
          </div>
          <div>
            <h3 className="font-bold text-brand-gold uppercase text-sm tracking-wider">Shop</h3>
            <ul className="mt-3 space-y-2 text-white/80">
              {CATEGORIES.filter((c) => c.key !== 'All').map((c) => (
                <li key={c.key}><Link to={`/?cat=${c.key}#catalog`} className="hover:text-brand-gold">{c.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-brand-gold uppercase text-sm tracking-wider">Need help?</h3>
            <a href={whatsappUrl('Hello, I have a question')} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-white/80 hover:text-brand-gold">
              <ChatIcon className="w-5 h-5" /> Chat with our team on WhatsApp
            </a>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 px-4 text-center text-[11px] sm:text-xs font-bold uppercase tracking-wider text-brand-gold">
          Smart shopping. Better prices. | WhatsApp ordering · No online payment
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
          © 2026 {SHOP_NAME}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
