import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useCart, clearCart } from '../lib/cart'
import { formatPrice, validateOrder, buildOrderMessage, whatsappUrl } from '../lib/utils'
import { useSeo } from '../lib/seo'

const ERRORS = {
  pincode_not_serviceable: 'Sorry, we do not deliver to this pincode yet.',
  out_of_stock: 'One of the items does not have enough stock. Please update your bag.',
  product_not_found: 'One of the items is no longer available. Please update your bag.',
  invalid_quantity: 'Please check the quantities in your bag.',
  invalid_size: 'Please choose a valid size for every item.',
  invalid_items: 'Your bag could not be read. Please add the items again.',
}
const EMPTY_FORM = { customer_name: '', mobile: '', address: '', pincode: '' }
const input = 'w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-ink'
const label = 'block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1'

function parseSizes(value) {
  return (value || '').split(',').map((s) => s.trim()).filter(Boolean)
}

export default function OrderPage() {
  const items = useCart()
  const [products, setProducts] = useState({})
  const [loaded, setLoaded] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [waLink, setWaLink] = useState('')

  useSeo({ title: 'Order | Shopping Bag', description: 'Enter delivery details to place your order.', path: '/order', noindex: true })

  const idsKey = [...new Set(items.map((i) => i.id))].sort().join(',')

  useEffect(() => {
    let cancelled = false
    const ids = idsKey ? idsKey.split(',') : []
    if (!ids.length) {
      setLoaded(true)
      return
    }
    supabase
      .from('products')
      .select('*')
      .in('id', ids)
      .then(({ data }) => {
        if (cancelled) return
        const map = {}
        ;(data || []).forEach((p) => { map[p.id] = p })
        setProducts(map)
        setLoaded(true)
      })
    return () => { cancelled = true }
  }, [idsKey])

  if (waLink) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <div className="w-16 h-16 bg-brand-gold rounded-full flex items-center justify-center mx-auto text-2xl font-bold">✓</div>
        <h1 className="text-2xl font-extrabold">Order ready</h1>
        <p className="text-sm text-slate-500">If WhatsApp did not open, tap the button below:</p>
        <a href={waLink} className="inline-block bg-brand-gold font-extrabold uppercase px-6 py-3 rounded-lg">Send order on WhatsApp</a>
      </div>
    )
  }

  if (!loaded) return <p className="px-4 py-10 text-slate-500">Loading…</p>

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Your bag is empty</h1>
        <Link to="/#catalog" className="inline-block bg-brand-gold font-extrabold uppercase px-6 py-3 rounded-lg">Shop now</Link>
      </div>
    )
  }

  // Show what the customer is ordering (prices come from the database)
  const summary = items.map((i) => {
    const p = products[i.id]
    const qty = p ? Math.min(i.quantity, Math.max(1, p.stock)) : i.quantity
    return { ...i, p, qty, line: p ? p.price * qty : 0 }
  })
  const grand = summary.reduce((n, r) => n + r.line, 0)
  const blocked = summary.find((r) => !r.p || r.p.stock <= 0 || (parseSizes(r.p.size).length > 0 && !r.size))

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const validationError = validateOrder(form)
    if (validationError) return setError(validationError)
    if (blocked) return setError('Please fix the items in your bag before placing the order.')

    setSending(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('place_order_cart', {
        p_customer_name: form.customer_name.trim(),
        p_mobile: form.mobile,
        p_address: form.address.trim(),
        p_pincode: form.pincode,
        p_items: items.map((i) => ({ product_id: i.id, quantity: i.quantity, size: i.size || '' })),
      })
      if (rpcError) {
        const code = Object.keys(ERRORS).find((k) => rpcError.message?.includes(k))
        throw new Error(code ? ERRORS[code] : 'We could not save your order. Please try again.')
      }

      const lines = data.lines.map((l) => ({
        id: l.product_id,
        name: l.name,
        size: l.size || '',
        quantity: l.quantity,
        price: l.price,
        total: l.total,
      }))
      const message = buildOrderMessage({
        lines,
        total: data.total,
        customer: {
          customer_name: form.customer_name.trim(),
          mobile: form.mobile,
          address: form.address.trim(),
          pincode: form.pincode,
        },
      })
      clearCart()
      const url = whatsappUrl(message)
      setWaLink(url)
      window.location.href = url
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/bag" className="text-sm text-slate-600 hover:text-brand-ink">← Back to bag</Link>
      <h1 className="text-2xl font-extrabold mt-4 mb-6">Order details</h1>

      <div className="border border-slate-200 rounded-xl p-4 mb-6 space-y-2">
        {summary.map((r) => (
          <div key={`${r.id}|${r.size}`} className="flex justify-between text-sm gap-3">
            <span className="min-w-0 truncate">
              {r.p ? r.p.name : r.id}{r.size ? ` (${r.size})` : ''} × {r.qty}
            </span>
            <span className="font-semibold whitespace-nowrap">{r.p ? formatPrice(r.line) : '—'}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold">
          <span>Total</span><span>{formatPrice(grand)}</span>
        </div>
      </div>

      {blocked && (
        <p className="text-sm text-rose-600 mb-4">
          Some items need attention (sold out, unavailable, or size missing).{' '}
          <Link to="/bag" className="underline font-semibold">Update your bag</Link>
        </p>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label}>Customer name</label>
          <input name="customer_name" value={form.customer_name} onChange={update} className={input} required />
        </div>
        <div>
          <label className={label}>Mobile number</label>
          <input name="mobile" type="tel" inputMode="numeric" maxLength={10} placeholder="10 digit" value={form.mobile} onChange={update} className={input} required />
        </div>
        <div>
          <label className={label}>Full address</label>
          <textarea name="address" rows={3} value={form.address} onChange={update} className={input} required />
        </div>
        <div>
          <label className={label}>Pincode</label>
          <input name="pincode" inputMode="numeric" maxLength={6} placeholder="6 digit" value={form.pincode} onChange={update} className={input} required />
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={sending || !!blocked}
          className="w-full bg-brand-gold hover:bg-yellow-400 disabled:opacity-50 text-brand-ink font-extrabold uppercase py-3.5 rounded-lg transition-colors"
        >
          {sending ? 'Sending…' : 'Send order on WhatsApp'}
        </button>
      </form>
    </div>
  )
}
