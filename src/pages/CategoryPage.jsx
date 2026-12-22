import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ProductCard from '../components/ProductCard'
import CategoryPills from '../components/CategoryPills'
import { categoryByKey } from '../lib/utils'
import { useSeo } from '../lib/seo'

export default function CategoryPage() {
  const { key } = useParams()
  const cat = categoryByKey(key)
  const [products, setProducts] = useState(null)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('featured')

  useSeo({
    title: `${cat ? cat.label : 'Category'} | Shopping Bag`,
    description: cat ? cat.description : 'Shop by category at Shopping Bag.',
    path: `/category/${key}`,
  })

  useEffect(() => {
    if (!cat || cat.key === 'All') return
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .eq('category', key)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setProducts(data)
      })
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    let arr = products || []
    if (sort === 'price-asc') arr = [...arr].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') arr = [...arr].sort((a, b) => b.price - a.price)
    return arr
  }, [products, sort])

  if (key === 'All') return <Navigate to="/#catalog" replace />
  if (!cat) {
    return (
      <p className="max-w-6xl mx-auto px-4 py-16 text-slate-600">
        Category not found. <Link to="/" className="underline">Back to home</Link>
      </p>
    )
  }

  return (
    <>
      <section className="max-w-6xl mx-auto px-4 pt-6">
        <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">← Back to home</Link>
        <div className="mt-4 bg-slate-100 rounded-2xl p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Shop by category</p>
          <h1 className="mt-2 text-4xl sm:text-6xl font-extrabold tracking-tight">{cat.label}</h1>
          <p className="mt-3 text-slate-600 max-w-lg">{cat.description}</p>
          {products && (
            <p className="mt-4 text-sm font-semibold">{products.length} product{products.length === 1 ? '' : 's'}</p>
          )}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 mt-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <CategoryPills active={key} />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products"
            className="hidden sm:block border border-slate-300 rounded-full px-3 py-2 text-sm bg-white focus:outline-none">
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>

        {error && <p className="text-rose-600">Unable to load products: {error}</p>}
        {!products && !error && <p className="text-slate-500">Loading…</p>}

        {products && list.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 pb-10">
            {list.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
        {products && list.length === 0 && (
          <div className="py-16 text-center">
            <h3 className="text-lg font-bold">New {cat.label.toLowerCase()} products are coming soon</h3>
            <Link to="/#catalog" className="inline-block mt-4 px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-full">See all products</Link>
          </div>
        )}
      </section>
    </>
  )
}
