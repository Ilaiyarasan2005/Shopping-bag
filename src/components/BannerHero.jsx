import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Shows the newest active banner from the admin Banners tab. Renders nothing if there is none.
export default function BannerHero() {
  const [banner, setBanner] = useState(null)

  useEffect(() => {
    supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setBanner(data))
  }, [])

  if (!banner) return null

  const image = (
    <img
      src={banner.image_url}
      alt={banner.title || 'Shopping Bag banner'}
      className="w-full h-auto rounded-2xl object-cover"
    />
  )

  return (
    <section className="max-w-6xl mx-auto px-4 pt-6">
      {banner.title && <h2 className="mb-3 text-xl sm:text-3xl font-extrabold text-slate-900">{banner.title}</h2>}
      {banner.link_url ? (
        <a href={banner.link_url} target="_blank" rel="noreferrer" className="block">{image}</a>
      ) : (
        image
      )}
    </section>
  )
}
