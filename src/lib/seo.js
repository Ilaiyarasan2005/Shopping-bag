import { useEffect } from 'react'

const SITE = import.meta.env.VITE_SITE_URL || ''

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

// Keeps title and meta tags in sync when the user moves between pages in the app.
// First-load SEO comes from the prerendered HTML written by scripts/build-seo.mjs.
export function useSeo({ title, description, image, path = '/', noindex = false }) {
  useEffect(() => {
    const url = SITE ? SITE + path : ''
    document.title = title
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    if (url) setMeta('property', 'og:url', url)
    if (image) setMeta('property', 'og:image', image)
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary')
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    if (url && !noindex) setCanonical(url)
  }, [title, description, image, path, noindex])
}
