# Shopping Bag: WhatsApp Order Website

A React + Vite storefront backed by Supabase. Customers browse products, choose a quantity, enter delivery details, and send the order to the shop on WhatsApp. Every order is saved in the database and stock is reduced automatically.

---

## 1. Requirements

- Node.js 18 or newer
- A free Supabase project
- A Vercel account (for deployment)

## 2. Run locally

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

Fill in `.env` (see section 4). Run the unit tests with:

```bash
npm test
```

## 3. Supabase setup

Run the SQL files **in this order** in the Supabase SQL Editor:

1. `supabase/schema.sql`: tables, row-level security (RLS), storage bucket
2. `supabase/migration_v2.sql`: product category and badge
3. `supabase/migration_v3.sql`: order placement function
4. `supabase/migration_v4.sql`: original price (strikethrough and % off)
5. `supabase/migration_v5.sql`: order quantity

Then:

1. **Authentication > Users > Add user**: create the admin with an email and a strong password. Tick *Auto Confirm User*.
2. Copy that user's UID and run:
   ```sql
   insert into admins (user_id) values ('PASTE-UID-HERE');
   ```
3. **Authentication > Providers > Email**: turn **public sign-ups OFF**.
4. **Authentication > Providers > Email > Password security**: turn **leaked password protection ON**.
5. Optional: **Authentication > Multi-factor**: enable MFA for the admin account.

Only `anon` keys go in the frontend. Never put the `service_role` key anywhere in this project.

## 4. Environment variables

| Variable | Example | Where |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` | `.env` and Vercel |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_...` | `.env` and Vercel |
| `VITE_WHATSAPP_NUMBER` | `919514732936` (country code + number, no `+`) | `.env` and Vercel |
| `VITE_SITE_URL` | `https://your-domain.com` (no trailing slash) | `.env` and Vercel |

`VITE_SITE_URL` is used for the sitemap, canonical links and social previews. Set it before the first production build.

## 5. Admin page

- URL: `https://your-domain.com/admin`
- Log in with the admin email and password.
- **Orders** tab: see orders, quantities and totals, and change status (pending, confirmed, packed, delivered, cancelled).
- **Products** tab: add, edit, delete products. Add the product image in either of two ways: upload a file (JPG, PNG, WebP or GIF, max 5 MB) or paste an https image link. If both are given, the uploaded file is used. Also set original price, category, badge, stock and visibility.
- Accounts that are signed in but are not in the `admins` table see an "Access denied" screen.

Product IDs may use letters, numbers, dash and underscore only (max 40 characters).

## 6. Delivery pincodes (optional)

If the `serviceable_pincodes` table is empty, every pincode is accepted. To limit delivery:

```sql
insert into serviceable_pincodes (pincode) values ('636001'), ('636002');
```

## 7. How an order works

1. Customer opens a product, chooses a quantity and clicks **Buy Now**.
2. Customer enters name, mobile number, full address and pincode.
3. The database function `place_order` checks the input, checks the pincode, checks stock, reduces stock, reads the real price from the database, and saves the order.
4. The browser opens WhatsApp with a pre-filled message. The product image link is the first line, so WhatsApp shows a picture preview. The message includes product ID, size, quantity, unit price, total, and customer details.

Note: the customer must press **Send** in WhatsApp. The order is saved in the database either way.

## 8. Deploy to Vercel

1. Push the project to GitHub.
2. Vercel > **Add New Project** > select the repository.
3. Add the four environment variables from section 4.
4. Click **Deploy**. The build runs `vite build` and then generates the SEO files.
5. After the first deploy, set `VITE_SITE_URL` to your real domain and redeploy.

`vercel.json` handles routing, so `/admin` and product links work on refresh. It also sets security headers (HSTS, CSP, frame blocking, no MIME sniffing).

## 9. SEO and AI answer engines

- Every build writes static HTML for the homepage and each active product, with its own title, description, Open Graph tags and structured data (Product, FAQPage, BreadcrumbList).
- `sitemap.xml`, `robots.txt` and `llms.txt` are generated at build time. The admin and checkout pages are excluded from search.
- After deploy: submit `https://your-domain.com/sitemap.xml` in Google Search Console.

## 10. Post-deploy checklist

Run through these on the live URL, in a normal browser and on a phone:

- [ ] Homepage loads, shows the header, search bar, hero, categories and FAQ
- [ ] A product card opens its product page with the correct price, stock and size
- [ ] Quantity `+` and `−` change the total, and stop at the stock limit
- [ ] Buy Now opens checkout with the correct quantity
- [ ] Invalid mobile, pincode, name and address show error messages
- [ ] Valid order: WhatsApp opens with the image link, quantity and total
- [ ] The order appears in the admin Orders tab, and stock went down
- [ ] A sold-out product shows "Sold out" and cannot be ordered
- [ ] `/admin` login works; a non-admin account sees "Access denied"
- [ ] Admin can add a product with an image and see it on the homepage
- [ ] `view-source:` on a product page shows the product title and JSON-LD
- [ ] `https://your-domain.com/sitemap.xml` and `/robots.txt` load

## 11. Project structure

```
src/
  App.jsx                 routes
  components/             Layout, ProductCard, QuantityStepper, CategoryPills, icons
  pages/                  Home, CategoryPage, ProductPage, BuyPage, Admin*
  lib/                    supabase client, utils (WhatsApp, validation), site (brand, FAQ), seo
scripts/build-seo.mjs     build-time static pages, sitemap, robots, llms.txt
supabase/                 SQL: schema and migrations
tests/                    unit tests for pure helper functions
```

## 12. Known limitations

- No order rate limit (removed by request). Add Cloudflare rate limiting or a captcha if spam appears.
- The WhatsApp number is part of the website code because the order link needs it. It is not secret.
- Category pages are rendered in the browser only. Search engines still index them, but the homepage and product pages are the main SEO pages.
- If an image upload succeeds but the product save fails, the uploaded image stays in storage.
