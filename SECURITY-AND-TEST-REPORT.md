# Shopping Bag: Security and Test Report

Status: ready for deployment after the manual steps in section 4 are done.

## 1. What was tested

### Automated (run in this review)
| Area | Test | Result |
|---|---|---|
| Unit tests | 8 tests: order validation, quantity clamp, discount, price format, WhatsApp message (image first, quantity, total), URL encoding | 8 of 8 pass |
| Build | `vite build` plus SEO generation, with sample products | Pass |
| Dependencies | `npm audit --omit=dev` | 0 vulnerabilities |
| Routing | Vercel-style server: `/`, `/product/:id`, `/buy/:id`, `/admin`, `/admin/dashboard`, `/category/:key`, unknown routes | Pass (all serve the app shell; products serve their own page) |
| Prerendered pages | Product title, canonical, robots, Open Graph image, JSON-LD, sold-out state | Pass |
| SEO files | `robots.txt` (admin and checkout blocked), `sitemap.xml` (one entry per product), `llms.txt` | Pass |
| Language | Build and source scanned for non-English or old brand text | Pass (none) |
| Database (live project) | Anon can read active products only; cannot read orders or admins; cannot insert or change products | Pass |
| Database (live project) | `place_order`: valid order, insufficient stock, sold-out product, inactive product, unknown product, bad mobile, bad pincode, bad name or address, bad quantity, pincode outside delivery list | Pass (tested inside rolled-back transactions; no test data left behind) |
| Database (live project) | Stock: 5 in stock, order of 3 accepted, order of 3 rejected, order of 2 accepted, stock ends at 0 | Pass |
| Secrets | No `service_role` key or `.env` file in the project | Pass |

### Not tested (needs a live URL and a real browser)
- Full click-through in a real browser: sign-up, admin login, image upload, opening WhatsApp on a phone.
- Real WhatsApp preview of the product image.
- Google Search Console indexing.
Use the post-deploy checklist in README.md section 10.

## 2. Bugs and issues found and fixed

| # | Severity | Issue | Fix |
|---|---|---|---|
| 1 | Medium | Any signed-in user could open the admin screen. Access was only blocked by RLS, so they saw empty lists with no explanation. | Admin dashboard now calls `is_admin()` and shows "Access denied" for non-admins. |
| 2 | Medium | Admin could save an original price lower than the selling price, which shows a wrong discount. | Form validation added. |
| 3 | Low | Unused import in the homepage (`CategoryPills`). | Removed. |
| 4 | Low | README was partly in Tanglish and missed the quantity, original price and admin steps. | Rewritten in English, with setup order, checklist and limitations. |
| 5 | Low | Schema comment in Tanglish. | Changed to English. |
| 6 | Medium | Security headers and CSP existed but were never checked against the built output. | Checked: no inline scripts, all asset and API hosts listed. |
| 7 | Low | No automated tests. | Added 8 unit tests and `npm test`. |

Earlier fixes (previous rounds) remain in place: stock and price handled on the server, per-product ID format, image type and size limits, `rls_auto_enable` locked down, react-router upgraded (0 audit findings).

## 3. Security analysis

### Controls in place
- **Row-level security** on all four public tables. Anonymous users see only active products and cannot see orders or admins.
- **Server-side order function** (`place_order`, security definer). It sets the price and stock. The browser sends only product ID, quantity and customer details, so the price cannot be changed from the browser.
- **Admin access** is checked in the database (`admins` table). Admin screens only load data the database allows.
- **Input validation** in the browser and again in the database (mobile format, pincode format, address length, quantity range).
- **Storage**: only admins can upload or change product images. Uploads limited to JPG, PNG, WebP and GIF, max 5 MB.
- **Security headers** in `vercel.json`: HSTS, Content-Security-Policy (no inline scripts, limited hosts), `X-Frame-Options: DENY`, `nosniff`, referrer policy, permissions policy.
- **XSS**: React escapes all output. Build-time HTML and JSON-LD are escaped.
- **Secrets**: only the publishable anon key is in the frontend. No service key in code.

### Accepted risks (by design)
- `place_order` is callable by anonymous visitors. It must be, because it is the checkout.
- `is_admin()` is callable by anonymous and signed-in users. RLS policies need it. It returns only true or false for the caller's own ID.
- No order rate limit (removed by request). Orders can be spammed. Add Cloudflare rate limiting if this happens.
- The WhatsApp number is in the website code. It cannot be hidden from a public site.
- The admin account uses email and password only, unless MFA is enabled.

### Open items the owner must complete
1. **Supabase > Authentication > Password security: enable leaked password protection.** The advisor reports it as disabled. This cannot be changed from code.
2. **Change the admin password** that was shared in chat earlier. Use a new, strong password.
3. Enable MFA for the admin account (recommended).
4. Set `VITE_SITE_URL` in Vercel to the real domain.

### Advisor results (live project, this review)
- `admins` has RLS on and no policies: intentional, the table is only read by the database function.
- `is_admin` and `place_order` are callable by public roles: intentional, see above.
- Leaked password protection disabled: open item 1.

## 4. Deployment readiness

Ready: the code builds, passes its tests, has 0 known dependency vulnerabilities, and the database is configured.

Before going live:
1. Complete the open items in section 3.
2. Deploy to Vercel with the four environment variables.
3. Set `VITE_SITE_URL` and redeploy.
4. Add at least one product in the admin page. The database has no products yet.
5. Run the post-deploy checklist in README.md section 10.
