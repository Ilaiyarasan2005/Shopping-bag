import { useEffect, useState } from 'react'
<<<<<<< HEAD
import { Link, useNavigate, useParams } from 'react-router-dom'
=======
import { Link, useParams } from 'react-router-dom'
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
import { supabase } from '../lib/supabase'
import { formatPrice, discountPercent, MAX_QTY } from '../lib/utils'
import QuantityStepper from '../components/QuantityStepper'
import { productFaq } from '../lib/site'
import { useSeo } from '../lib/seo'
<<<<<<< HEAD
import { addToCart } from '../lib/cart'
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3

// products.size holds the offered sizes, comma separated (e.g. "S,M,L")
function parseSizes(value) {
  return (value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function ProductPage() {
  const { id } = useParams()
<<<<<<< HEAD
  const navigate = useNavigate()
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
  const [product, setProduct] = useState(null)
  const [state, setState] = useState('loading')
  const [qty, setQty] = useState(1)
  const [size, setSize] = useState('')
<<<<<<< HEAD
  const [added, setAdded] = useState(false)
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3

  useEffect(() => {
    setState('loading')
    setQty(1)
    setSize('')
<<<<<<< HEAD
    setAdded(false)
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
    supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        setProduct(data)
        setState(data ? 'ok' : 'missing')
      })
  }, [id])

  const sizes = product ? parseSizes(product.size) : []
  const desc = product
    ? (product.description || `Buy ${product.name} online at Shopping Bag. Sizes: ${sizes.join(', ') || 'standard'}.`).slice(0, 155)
    : ''

  useSeo({
    title: product ? `${product.name} | Shopping Bag` : 'Product | Shopping Bag',
    description: desc,
    image: product?.image_url || undefined,
    path: `/product/${id}`,
  })

  if (state === 'loading') return <p className="px-4 py-10 text-slate-500">Loading…</p>
  if (state === 'missing')
    return (
      <p className="px-4 py-10">
        Product not found. <Link to="/" className="underline">Back to home</Link>
      </p>
    )

  const soldOut = product.stock <= 0
  const maxQty = Math.min(MAX_QTY, product.stock)
  const off = discountPercent(product.price, product.original_price)
  const sizeMissing = sizes.length > 0 && !size
  const buyHref =
    `/buy/${product.id}?qty=${qty}` + (size ? `&size=${encodeURIComponent(size)}` : '')

<<<<<<< HEAD
  function handleAddToBag() {
    addToCart({ id: product.id, size, quantity: qty })
    setAdded(true)
  }

=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <Link to="/#catalog" className="text-sm text-slate-600 hover:text-brand-ink">← Back to collection</Link>

      <article className="grid md:grid-cols-2 gap-8 mt-6 items-start">
        <div className="bg-slate-100 rounded-2xl overflow-hidden aspect-square">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 text-6xl font-bold">{product.name[0]}</div>
          )}
        </div>

        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-goldDark">
            {product.category || 'Products'} · {soldOut ? 'Out of stock' : 'In stock'}
          </p>
          <div>
            <h1 className="text-3xl font-extrabold">{product.name}</h1>
            <p className="text-xs text-slate-400 mt-1">Product ID: {product.id}</p>
          </div>

          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-3xl font-extrabold">{formatPrice(product.price)}</span>
            {product.original_price > product.price && (
              <>
                <span className="text-slate-400 line-through">{formatPrice(product.original_price)}</span>
                <span className="text-sm font-semibold text-emerald-700">{off}% off</span>
              </>
            )}
          </div>

          {sizes.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Size {!size && <span className="text-rose-600 normal-case tracking-normal">(please choose)</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
<<<<<<< HEAD
                    onClick={() => { setSize(s); setAdded(false) }}
=======
                    onClick={() => setSize(s)}
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
                    disabled={soldOut}
                    aria-pressed={size === s}
                    className={`min-w-[3rem] px-4 py-2 rounded-lg text-sm font-semibold border transition-colors disabled:opacity-40 ${
                      size === s ? 'bg-brand-ink text-white border-brand-ink' : 'bg-white text-brand-ink border-slate-300 hover:border-brand-ink'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.description && <p className="text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>}

          {!soldOut && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Quantity</p>
              <div className="flex items-center gap-4">
<<<<<<< HEAD
                <QuantityStepper value={qty} max={maxQty} onChange={(v) => { setQty(v); setAdded(false) }} />
=======
                <QuantityStepper value={qty} max={maxQty} onChange={setQty} />
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
                <p className="text-sm text-slate-500">{product.stock} in stock</p>
              </div>
              <p className="mt-4 text-lg">
                Total: <span className="font-extrabold">{formatPrice(product.price * qty)}</span>
              </p>
            </div>
          )}

<<<<<<< HEAD
          <div className="pt-2 space-y-3">
=======
          <div className="pt-2">
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
            {soldOut ? (
              <button disabled className="w-full bg-slate-300 text-white font-bold uppercase py-3.5 rounded-lg">Sold out</button>
            ) : sizeMissing ? (
              <button disabled className="w-full bg-slate-200 text-slate-500 font-bold uppercase py-3.5 rounded-lg">Choose a size</button>
            ) : (
<<<<<<< HEAD
              <>
                <button
                  type="button"
                  onClick={handleAddToBag}
                  className="w-full border-2 border-brand-ink hover:bg-brand-ink hover:text-white text-brand-ink font-extrabold uppercase py-3.5 rounded-lg transition-colors"
                >
                  Add to Bag
                </button>
                {added && (
                  <p className="text-sm text-emerald-700 text-center">
                    Added to your bag.{' '}
                    <button type="button" onClick={() => navigate('/bag')} className="underline font-semibold">View bag</button>
                  </p>
                )}
                <Link
                  to={buyHref}
                  className="block text-center w-full bg-brand-gold hover:bg-yellow-400 text-brand-ink font-extrabold uppercase py-3.5 rounded-lg transition-colors"
                >
                  Buy Now
                </Link>
              </>
            )}
            <p className="text-xs text-slate-500 text-center">Your order opens in WhatsApp after you enter delivery details.</p>
=======
              <Link
                to={buyHref}
                className="block text-center w-full bg-brand-gold hover:bg-yellow-400 text-brand-ink font-extrabold uppercase py-3.5 rounded-lg transition-colors"
              >
                Buy Now
              </Link>
            )}
            <p className="text-xs text-slate-500 mt-3 text-center">Your order opens in WhatsApp after you enter delivery details.</p>
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
          </div>
        </div>
      </article>

      <section className="mt-16 border-t border-slate-200 pt-10">
        <h2 className="text-xl font-extrabold mb-6">About {product.name}</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {productFaq(product).map((f) => (
            <div key={f.q} className="border border-slate-200 rounded-xl p-5">
              <h3 className="font-bold">{f.q}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
