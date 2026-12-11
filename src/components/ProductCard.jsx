import { Link } from 'react-router-dom'
import { formatPrice, discountPercent } from '../lib/utils'

export default function ProductCard({ product: p }) {
  const soldOut = p.stock <= 0
  const off = discountPercent(p.price, p.original_price)
  return (
    <div className="flex flex-col">
      <Link to={`/product/${p.id}`} className="relative block aspect-square rounded-xl bg-slate-100 overflow-hidden group">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300 text-5xl font-bold">{p.name[0]}</div>
        )}
        {p.badge && (
          <span className="absolute top-3 left-3 bg-brand-gold text-brand-ink text-[11px] font-extrabold uppercase px-2.5 py-1 rounded">{p.badge}</span>
        )}
        {soldOut && <span className="absolute inset-0 bg-white/70 flex items-center justify-center font-bold">SOLD OUT</span>}
      </Link>

      <div className="mt-3 flex-1">
        {p.category && <p className="text-[11px] font-bold uppercase tracking-wider text-brand-goldDark">{p.category}</p>}
        <h3 className="font-semibold leading-snug mt-0.5">{p.name}</h3>
        <div className="mt-1 flex items-baseline gap-2 flex-wrap">
          <span className="font-bold">{formatPrice(p.price)}</span>
          {p.original_price > p.price && <span className="text-sm text-slate-400 line-through">{formatPrice(p.original_price)}</span>}
          {off > 0 && <span className="text-xs font-semibold text-emerald-700">{off}% off</span>}
        </div>
      </div>

      {soldOut ? (
        <button disabled className="mt-3 w-full border border-slate-300 text-slate-400 py-2.5 rounded-lg text-sm font-semibold">Sold out</button>
      ) : (
        <Link to={`/buy/${p.id}`} className="mt-3 w-full text-center border border-brand-ink py-2.5 rounded-lg text-sm font-semibold hover:bg-brand-ink hover:text-white transition-colors">
          + Buy now
        </Link>
      )}
    </div>
  )
}
