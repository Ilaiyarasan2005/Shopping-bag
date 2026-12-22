import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useCart, setCartQty, removeFromCart } from '../lib/cart'
import { formatPrice, MAX_QTY } from '../lib/utils'
import { useSeo } from '../lib/seo'

function parseSizes(value) {
  return (value || '').split(',').map((s) => s.trim()).filter(Boolean)
}

export default function BagPage() {
  const items = useCart()
  const [products, setProducts] = useState({})
  const [loading, setLoading] = useState(false)

  useSeo({ title: 'Bag | Shopping Bag', description: 'Review the items in your bag.', path: '/bag', noindex: true })

  const idsKey = [...new Set(items.map((i) => i.id))].sort().join(',')

  // Prices and stock always come from the database, never from the browser
  useEffect(() => {
    let cancelled = false
    const ids = idsKey ? idsKey.split(',') : []
    if (!ids.length) {
      setProducts({})
      return
    }
    setLoading(true)
    supabase
      .from('products')
      .select('*')
      .in('id', ids)
      .then(({ data }) => {
        if (cancelled) return
        const map = {}
        ;(data || []).forEach((p) => { map[p.id] = p })
        setProducts(map)
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idsKey])

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Your bag is empty</h1>
        <p className="text-slate-500">Add products from the shop to see them here.</p>
        <Link to="/#catalog" className="inline-block bg-brand-gold font-extrabold uppercase px-6 py-3 rounded-lg">Shop now</Link>
      </div>
    )
  }

  const rows = items.map((item) => {
    const product = products[item.id]
    const available = !!product && product.stock > 0
    const maxQty = product ? Math.max(1, Math.min(MAX_QTY, product.stock)) : 1
    const qty = Math.min(item.quantity, maxQty)
    const offered = product ? parseSizes(product.size) : []
    const sizeMissing = !!product && offered.length > 0 && !item.size
    const lineTotal = product ? product.price * qty : 0
    return { item, product, available, qty, maxQty, sizeMissing, lineTotal }
  })

  const total = rows.reduce((n, r) => n + (r.available && !r.sizeMissing ? r.lineTotal : 0), 0)
  // Checkout only when every line is available and has its size chosen
  const canCheckout = !loading && rows.every((r) => r.available && !r.sizeMissing)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-extrabold mb-6">Your bag</h1>

      <div className="space-y-4">
        {rows.map(({ item, product, available, qty, maxQty, sizeMissing, lineTotal }) => (
          <div key={`${item.id}|${item.size}`} className="flex gap-4 border border-slate-200 rounded-xl p-4">
            <div className="w-24 h-24 rounded-lg bg-slate-100 overflow-hidden shrink-0">
              {product?.image_url ? (
                <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold text-2xl">{product ? product.name[0] : '?'}</div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold truncate">{product ? product.name : 'Product'}</p>
                  <p className="text-xs text-slate-500">ID: {item.id}{item.size ? ` · Size: ${item.size}` : ''}</p>
                </div>
                {product && <p className="font-extrabold whitespace-nowrap">{formatPrice(product.price)}</p>}
              </div>

              {!product && !loading && <p className="text-sm text-rose-600">This product is no longer available.</p>}
              {product && !available && <p className="text-sm text-rose-600">Sold out.</p>}
              {sizeMissing && <p className="text-sm text-rose-600">Please choose a size on the product page.</p>}
              {product && available && qty < item.quantity && (
                <p className="text-sm text-amber-700">Only {product.stock} left. Quantity adjusted.</p>
              )}

              <div className="flex items-center justify-between gap-3 flex-wrap">
                {product && available ? (
                  <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
                    <button type="button" aria-label="Decrease" disabled={qty <= 1}
                      onClick={() => setCartQty(item.id, item.size, qty - 1)}
                      className="w-9 h-9 font-bold disabled:text-slate-300">−</button>
                    <span className="w-10 text-center font-bold">{qty}</span>
                    <button type="button" aria-label="Increase" disabled={qty >= maxQty}
                      onClick={() => setCartQty(item.id, item.size, qty + 1)}
                      className="w-9 h-9 font-bold disabled:text-slate-300">+</button>
                  </div>
                ) : <span />}
                <div className="flex items-center gap-4">
                  {product && available && <span className="font-bold">{formatPrice(lineTotal)}</span>}
                  <button type="button" onClick={() => removeFromCart(item.id, item.size)} className="text-sm underline text-slate-600">Remove</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-slate-200 pt-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Total (before delivery confirmation)</p>
          <p className="text-2xl font-extrabold">{formatPrice(total)}</p>
        </div>
        {canCheckout ? (
          <Link to="/order" className="bg-brand-gold hover:bg-yellow-400 text-brand-ink font-extrabold uppercase px-6 py-3.5 rounded-lg">Checkout</Link>
        ) : (
          <button disabled className="bg-slate-200 text-slate-500 font-extrabold uppercase px-6 py-3.5 rounded-lg">Checkout</button>
        )}
      </div>
      <p className="mt-4 text-sm"><Link to="/#catalog" className="underline text-slate-600">Continue shopping</Link></p>
    </div>
  )
}
