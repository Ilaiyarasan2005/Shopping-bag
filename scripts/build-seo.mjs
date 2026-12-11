// Runs after `vite build`. Writes into dist/:
//  - prerendered HTML for the homepage and every active product (SEO, social previews, AI answer engines)
//  - sitemap.xml, robots.txt, llms.txt
// Reads VITE_* values from .env locally, or from Vercel environment variables.
// SEO_TEST_PRODUCTS (JSON array) can be set to test without a database connection.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { SHOP_NAME, SHOP_TAGLINE, HOME_FAQ, productFaq } from '../src/lib/site.js'

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
}

const DIST = 'dist'
const SITE = (process.env.VITE_SITE_URL || '').replace(/\/$/, '')
const base = SITE || 'https://your-domain.com'
if (!SITE) console.warn('VITE_SITE_URL is not set. SEO files will use a placeholder domain.')

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const faqHtml = (f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`
const productPath = (p) => `/product/${encodeURIComponent(p.id)}`

async function loadProducts() {
  if (process.env.SEO_TEST_PRODUCTS) return JSON.parse(process.env.SEO_TEST_PRODUCTS)
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    console.warn('Supabase env missing. Prerendering homepage only.')
    return []
  }
  try {
    const res = await fetch(`${url}/rest/v1/products?select=*&is_active=eq.true&order=created_at.desc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('Could not load products. Prerendering homepage only:', err.message)
    return []
  }
}

const template = readFileSync(join(DIST, 'index.html'), 'utf8')
if (!template.includes('<div id="root"></div>')) throw new Error('dist/index.html: root element not found')

function withHead(meta, bodyHtml) {
  const url = base + meta.path
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    `<meta property="og:site_name" content="${esc(SHOP_NAME)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    meta.image ? `<meta property="og:image" content="${esc(meta.image)}" />` : '',
    `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}" />`,
    meta.jsonLd
      ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ')

  return template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+(name|property)="(description|robots|og:[\w:]+|twitter:card)"[^>]*>/g, '')
    .replace('</head>', `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`)
}

function write(path, content) {
  const full = join(DIST, path)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
}

const products = await loadProducts()

// Homepage
const homeBody = `
<header><a href="/">${esc(SHOP_NAME)}</a></header>
<main>
  <h1>${esc(SHOP_NAME)}</h1>
  <p>${esc(SHOP_TAGLINE)}</p>
  <h2>Products</h2>
  ${
    products.length
      ? `<ul>${products
          .map(
            (p) =>
              `<li><a href="${productPath(p)}">${esc(p.name)}</a> · ${money(p.price)}${
                p.size ? ` · Size ${esc(p.size)}` : ''
              }</li>`
          )
          .join('')}</ul>`
      : '<p>New products are coming soon.</p>'
  }
  <section><h2>Frequently asked questions</h2>${HOME_FAQ.map(faqHtml).join('')}</section>
</main>
<footer>© 2026 ${esc(SHOP_NAME)}</footer>`

write(
  'index.html',
  withHead(
    {
      title: `${SHOP_NAME} | Audio, Workspace and Everyday Carry`,
      description: `${SHOP_TAGLINE} Delivery across India.`.slice(0, 155),
      path: '/',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', name: SHOP_NAME, url: base + '/' },
          { '@type': 'Organization', name: SHOP_NAME, url: base + '/' },
          {
            '@type': 'FAQPage',
            mainEntity: HOME_FAQ.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      },
    },
    homeBody
  )
)

// Product pages
for (const p of products) {
  const path = productPath(p)
  const desc = `${p.name} from ${SHOP_NAME}, ${money(p.price)}. ${p.stock > 0 ? 'In stock.' : 'Currently sold out.'} ${
    p.description || ''
  }`
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 155)
  const faq = productFaq(p)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: p.name,
        sku: p.id,
        description: desc,
        ...(p.image_url ? { image: p.image_url } : {}),
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: p.price,
          availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          url: base + path,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: base + '/' },
          { '@type': 'ListItem', position: 2, name: p.name, item: base + path },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  }

  const body = `
<nav><a href="/">${esc(SHOP_NAME)}</a> › ${esc(p.category || 'Products')} › ${esc(p.name)}</nav>
<main>
  <h1>${esc(p.name)}</h1>
  <p>Price: ${money(p.price)}</p>
  <p>Availability: ${p.stock > 0 ? 'In stock' : 'Sold out'}</p>
  ${p.size ? `<p>Size: ${esc(p.size)}</p>` : ''}
  ${p.description ? `<p>${esc(p.description)}</p>` : ''}
  <p><a href="/buy/${encodeURIComponent(p.id)}">Buy Now</a></p>
  <section><h2>About ${esc(p.name)}</h2>${faq.map(faqHtml).join('')}</section>
  <p><a href="/">Back to all products</a></p>
</main>`

  write(
    join('product', encodeURIComponent(p.id), 'index.html'),
    withHead(
      {
        title: `${p.name} | ${SHOP_NAME}`,
        description: desc,
        path,
        type: 'product',
        image: p.image_url || undefined,
        jsonLd,
      },
      body
    )
  )
}

// Sitemap, robots, and llms.txt for AI answer engines
const paths = ['/', ...products.map(productPath)]
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${base}${p}</loc></url>`)
    .join('\n')}\n</urlset>\n`
)
write(
  'robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /buy/\n\nSitemap: ${base}/sitemap.xml\n`
)
write(
  'llms.txt',
  `# ${SHOP_NAME}

> ${SHOP_TAGLINE} Orders are placed through a form on the website and confirmed on WhatsApp.

## Products
${
  products.length
    ? products
        .map((p) => `- [${p.name}](${base}${productPath(p)}): ${money(p.price)}, ${p.stock > 0 ? 'in stock' : 'sold out'}`)
        .join('\n')
    : '- New products are coming soon.'
}

## Frequently asked questions
${HOME_FAQ.map((f) => `- ${f.q} ${f.a}`).join('\n')}
`
)

console.log(`SEO build complete: homepage + ${products.length} product page(s), sitemap, robots.txt, llms.txt`)
