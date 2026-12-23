import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import { TruckIcon, ChatIcon, ShieldIcon } from '../components/icons'
import { CATEGORIES, matchesSearch } from '../lib/utils'
import BannerHero from '../components/BannerHero'
import { HOME_FAQ } from '../lib/site'
import { useSeo } from '../lib/seo'

export default function Home() {
  const [params] = useSearchParams()
  const [products, setProducts] = useState(null)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('featured')
  const q = (params.get('q') || '').trim().toLowerCase()

  useSeo({
    title: 'Shopping Bag | Women, Men, Kids and Accessories',
    description: 'Everyday fashion and accessories for women, men, kids and more. Order directly on WhatsApp with delivery across India.',
    path: '/',
  })

  useEffect(() => {
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setProducts(data)
      })
  }, [])

  const list = useMemo(() => {
    let arr = (products || []).filter(
      (p) => matchesSearch(p, q)
    )
    if (sort === 'price-asc') arr = [...arr].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') arr = [...arr].sort((a, b) => b.price - a.price)
    return arr
  }, [products, q, sort])

<<<<<<< HEAD
=======
  const heroImage = products?.find((p) => p.image_url)?.image_url
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
  const trending = (products || []).slice(0, 4)

  return (
    <>
      <BannerHero />
      <section className="max-w-6xl mx-auto px-4 pt-8 sm:pt-12">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">The everyday shopping destination</p>
        <h1 className="mt-3 text-4xl sm:text-6xl font-extrabold leading-[1.05] tracking-tight">
          Find your style.
          <br />
          <span className="text-amber-500">Love the price.</span>
        </h1>
        <p className="mt-4 text-slate-600 max-w-md leading-relaxed">
          Discover everyday essentials across fashion, kidswear and accessories. Easy ordering, directly on WhatsApp.
        </p>
        <a href="#catalog" className="inline-block mt-6 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold px-6 py-3.5 rounded-lg transition-colors">
          Explore collection →
        </a>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <span>✓ Simple ordering</span><span>✓ Personal support</span><span>✓ No online payment</span>
        </p>
<<<<<<< HEAD
=======
        <div className="relative mt-8 rounded-2xl overflow-hidden bg-slate-100 aspect-[4/3] sm:aspect-[16/7]">
          {heroImage && <img src={heroImage} alt="" className="w-full h-full object-cover" />}
          <div className="absolute left-4 bottom-4 bg-white px-5 py-4 rounded-xl shadow-sm">
            <p className="text-xl font-extrabold">Good finds.</p>
            <p className="text-amber-600 font-semibold">Better prices.</p>
          </div>
        </div>
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
      </section>

      <section className="max-w-6xl mx-auto px-4 mt-8 grid sm:grid-cols-3 gap-5 border-b border-slate-200 pb-8">
        <div className="flex gap-3"><TruckIcon className="w-6 h-6 text-amber-600 shrink-0" /><div><p className="font-bold">Delivery support</p><p className="text-sm text-slate-500">Details confirmed on WhatsApp</p></div></div>
        <div className="flex gap-3"><ChatIcon className="w-6 h-6 text-amber-600 shrink-0" /><div><p className="font-bold">Easy WhatsApp orders</p><p className="text-sm text-slate-500">Chat directly with our team</p></div></div>
        <div className="flex gap-3"><ShieldIcon className="w-6 h-6 text-amber-600 shrink-0" /><div><p className="font-bold">Personal assistance</p><p className="text-sm text-slate-500">We help before confirmation</p></div></div>
      </section>

      <section className="max-w-6xl mx-auto px-4 mt-10">
        <h2 className="text-2xl font-extrabold mb-4">Shop by category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CATEGORIES.filter((c) => c.key !== 'All').map((c) => (
            <Link key={c.key} to={`/category/${c.key}`} className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-5 transition-colors">
              <p className="font-bold text-lg">{c.label}</p>
              <p className="text-sm text-slate-500 mt-1 leading-snug">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {!q && products && trending.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 mt-12">
          <h2 className="text-2xl font-extrabold mb-4">Trending products</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8">
            {trending.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      <section id="catalog" className="max-w-6xl mx-auto px-4 mt-12 scroll-mt-40">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl font-extrabold">{q ? `Results for "${params.get('q')}"` : 'All products'}</h2>
            {products && <p className="text-sm text-slate-500 mt-1">{list.length} product{list.length === 1 ? '' : 's'}</p>}
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products"
            className="border border-slate-300 rounded-full px-3 py-2 text-sm bg-white focus:outline-none">
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>

        {error && <p className="text-rose-600">Unable to load products: {error}</p>}
        {!products && !error && <p className="text-slate-500">Loading…</p>}

        {products && list.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8">
            {list.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {products && list.length === 0 && (
          <div className="py-16 text-center">
            <h3 className="text-lg font-bold">{products.length ? 'No matching products' : 'New products are coming soon'}</h3>
            {q && <Link to="/#catalog" className="inline-block mt-4 px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-full">Clear search</Link>}
          </div>
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 mt-16 pb-6">
        <h2 className="text-2xl font-extrabold mb-6">Frequently asked questions</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {HOME_FAQ.map((f) => (
            <div key={f.q} className="border border-slate-200 rounded-xl p-5">
              <h3 className="font-bold">{f.q}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
