import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatPrice, validateOrder, buildWhatsAppMessage, whatsappUrl, clampQty } from '../lib/utils'
import { useSeo } from '../lib/seo'

const ERRORS = {
  pincode_not_serviceable: 'Sorry, we do not deliver to this pincode yet.',
  out_of_stock: 'Sorry, there is not enough stock for this quantity. Please reduce it.',
  product_not_found: 'This product is no longer available.',
  invalid_quantity: 'Please choose a quantity between 1 and 20.',
  invalid_size: 'Please choose one of the available sizes.',
}
const EMPTY_FORM = { customer_name: '', mobile: '', address: '', pincode: '' }
const input = 'w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-ink'
const label = 'block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1'

function parseSizes(value) {
  return (value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function BuyPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [product, setProduct] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [waLink, setWaLink] = useState('')

  useSeo({ title: 'Checkout | Shopping Bag', description: 'Complete your delivery details.', path: `/buy/${id}`, noindex: true })

  useEffect(() => {
    supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setProduct(data)
        setLoaded(true)
      })
  }, [id])

  if (!loaded) return <p className="px-4 py-10 text-slate-500">Loading…</p>
  if (!product)
    return (
      <p className="px-4 py-10">
        Product not found. <Link to="/" className="underline">Back to home</Link>
      </p>
    )

  const qty = clampQty(params.get('qty'), product.stock)
  const total = product.price * qty

  // Size: must be one of the sizes the product offers
  const offered = parseSizes(product.size)
  const requestedSize = params.get('size') || ''
  const size = offered.find((s) => s.toLowerCase() === requestedSize.trim().toLowerCase()) || ''
  const sizeMissing = offered.length > 0 && !size

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const validationError = validateOrder(form)
    if (validationError) return setError(validationError)
    if (sizeMissing) return setError('Please choose a size on the product page first.')

    setSending(true)
    try {
      // Server checks input, pincode, size and stock, reduces stock, and sets the real price and total
      const { data, error: rpcError } = await supabase.rpc('place_order', {
        p_product_id: product.id,
        p_customer_name: form.customer_name.trim(),
        p_mobile: form.mobile,
        p_address: form.address.trim(),
        p_pincode: form.pincode,
        p_quantity: qty,
        p_size: size || null,
      })
      if (rpcError) {
        const code = Object.keys(ERRORS).find((k) => rpcError.message?.includes(k))
        throw new Error(code ? ERRORS[code] : 'We could not save your order. Please try again.')
      }

      const confirmed = {
        id: data.order_id,
        customer_name: form.customer_name.trim(),
        mobile: form.mobile,
        address: form.address.trim(),
        pincode: form.pincode,
      }
      const item = {
        id: data.product_id,
        name: data.name,
        price: data.price,
        size: data.size || '',
        image_url: data.image_url,
        quantity: data.quantity,
        total: data.total,
      }
      const url = whatsappUrl(buildWhatsAppMessage(item, confirmed))
      setWaLink(url)
      window.location.href = url
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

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

  if (product.stock <= 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold">Sold out</h1>
        <Link to="/" className="inline-block underline">Back to collection</Link>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8">
      <Link to={`/product/${product.id}`} className="text-sm text-slate-600 hover:text-brand-ink">← Back to product</Link>
      <h1 className="text-2xl font-extrabold mt-4 mb-6">Checkout</h1>

      {sizeMissing && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl mb-6 text-sm">
          Please choose a size first. <Link to={`/product/${product.id}`} className="underline font-semibold">Go back to the product</Link>
        </div>
      )}

      <div className="p-4 bg-brand-sand rounded-xl mb-6 flex items-center justify-between gap-4">
        <div>
          <div className="font-semibold">{product.name}</div>
          <div className="text-xs text-slate-500">
            {size && `Size: ${size} · `}Product ID: {product.id} · Qty: {qty}
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-extrabold">{formatPrice(total)}</div>
          {qty > 1 && <div className="text-xs text-slate-500">{formatPrice(product.price)} each</div>}
        </div>
      </div>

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
          disabled={sending || sizeMissing}
          className="w-full bg-brand-gold hover:bg-yellow-400 disabled:opacity-50 text-brand-ink font-extrabold uppercase py-3.5 rounded-lg transition-colors"
        >
          {sending ? 'Sending…' : 'Send order on WhatsApp'}
        </button>
      </form>
    </div>
  )
}
