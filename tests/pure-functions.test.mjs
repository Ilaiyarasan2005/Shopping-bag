// Unit tests for pure helper functions and the cart store. Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// Load src/lib/utils.js without Vite: replace the Vite env reads and the site.js re-export
const here = dirname(fileURLToPath(import.meta.url))
let src = readFileSync(join(here, '..', 'src', 'lib', 'utils.js'), 'utf8')
src = src
  .replace(/import\.meta\.env\.VITE_WHATSAPP_NUMBER \|\| '919514732936'/, "'919514732936'")
  .replace(/import\.meta\.env\.VITE_SITE_URL/g, 'undefined')
  .replace("export { SHOP_NAME } from './site.js'", "export const SHOP_NAME = 'Shopping Bag'")
const u = await import('data:text/javascript,' + encodeURIComponent(src))

const customer = { customer_name: 'Ravi', mobile: '9876543210', address: '12 Main Street, Salem', pincode: '636001' }

test('validateOrder accepts a correct order', () => {
  assert.equal(u.validateOrder(customer), null)
})

test('validateOrder rejects bad mobile, pincode, address and name', () => {
  assert.match(u.validateOrder({ ...customer, mobile: '1234567890' }), /mobile/)
  assert.match(u.validateOrder({ ...customer, mobile: '98765' }), /mobile/)
  assert.match(u.validateOrder({ ...customer, pincode: '12345' }), /pincode/)
  assert.match(u.validateOrder({ ...customer, address: 'short' }), /address/)
  assert.match(u.validateOrder({ ...customer, customer_name: '   ' }), /name/)
})

test('clampQty keeps quantity between 1 and the available stock', () => {
  assert.equal(u.clampQty('3', 5), 3)
  assert.equal(u.clampQty('99', 5), 5)
  assert.equal(u.clampQty(null, 5), 1)
  assert.equal(u.clampQty('abc', 5), 1)
  assert.equal(u.clampQty('0', 5), 1)
  assert.equal(u.clampQty('2', 0), 1)
})

test('discountPercent handles missing and lower original prices', () => {
  assert.equal(u.discountPercent(599, 999), 40)
  assert.equal(u.discountPercent(599, null), 0)
  assert.equal(u.discountPercent(599, 500), 0)
})

test('formatPrice uses rupee sign and Indian digit grouping', () => {
  assert.equal(u.formatPrice(1198), '₹1,198')
  assert.equal(u.formatPrice(null), '₹0')
})

test('single-product WhatsApp message starts with the product page link and says Order ID: Coming soon', () => {
  const msg = u.buildWhatsAppMessage(
    { id: 'P1023', name: 'Kurti', size: 'M', price: 599, quantity: 2, total: 1198, image_url: 'https://img.example/p.jpg' },
    { id: 'o1', ...customer }
  )
  assert.ok(msg.startsWith('/product/P1023'), 'first line must be the product page link')
  assert.ok(!msg.includes('img.example'), 'product image URL is no longer the first line')
  assert.match(msg, /Qty: 2/)
  assert.match(msg, /Total: ₹1,198/)
  assert.match(msg, /Order ID: Coming soon/)
  assert.ok(!msg.includes('Order ID: o1'))
})

test('multi-line order message lists every item with its product page link and grand total', () => {
  const msg = u.buildOrderMessage({
    lines: [
      { id: 'P1', name: 'Kurti', size: 'M', quantity: 2, price: 599, total: 1198 },
      { id: 'P2', name: 'Shirt', size: '', quantity: 1, price: 749, total: 749 },
    ],
    total: 1947,
    customer,
  })
  assert.ok(msg.startsWith('/product/P1\n'))
  assert.match(msg, /1\. Kurti/)
  assert.match(msg, /2\. Shirt/)
  assert.match(msg, /Product page: \/product\/P2/)
  assert.match(msg, /Grand total: ₹1,947/)
  assert.match(msg, /Order ID: Coming soon/)
})

test('whatsappUrl encodes the message text', () => {
  assert.equal(u.whatsappUrl('Hi & bye'), 'https://wa.me/919514732936?text=Hi%20%26%20bye')
})

test('matchesSearch finds products by name, category, badge, size and description', () => {
  const p = { name: 'Elegant Floral Kurti', description: 'Soft cotton', category: 'Women', badge: 'Bestseller', size: 'S,M,L' }
  assert.equal(u.matchesSearch(p, ''), true)
  assert.equal(u.matchesSearch(p, '   '), true)
  assert.equal(u.matchesSearch(p, 'FLORAL'), true)
  assert.equal(u.matchesSearch(p, 'women'), true)
  assert.equal(u.matchesSearch(p, 'bestseller'), true)
  assert.equal(u.matchesSearch(p, 'cotton'), true)
  assert.equal(u.matchesSearch(p, 'M,L'), true)
  assert.equal(u.matchesSearch(p, 'kids'), false)
})

test('matchesSearch does not crash on missing fields', () => {
  assert.equal(u.matchesSearch({ name: 'Shirt' }, 'shirt'), true)
  assert.equal(u.matchesSearch({ name: 'Shirt', description: null, category: null }, 'xyz'), false)
})

// ---- Cart store (uses an in-memory localStorage stand-in) ----
const memory = new Map()
globalThis.localStorage = {
  getItem: (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: (k) => memory.delete(k),
}
const cart = await import('../src/lib/cart.js')

test('cart adds, merges, updates and removes lines by product and size', () => {
  cart.clearCart()
  cart.addToCart({ id: 'P1', size: 'M', quantity: 1 })
  cart.addToCart({ id: 'P1', size: 'M', quantity: 2 })
  cart.addToCart({ id: 'P1', size: 'L', quantity: 1 })
  assert.deepEqual(cart.getCart(), [
    { id: 'P1', size: 'M', quantity: 3 },
    { id: 'P1', size: 'L', quantity: 1 },
  ])
  cart.setCartQty('P1', 'L', 4)
  assert.equal(cart.getCart()[1].quantity, 4)
  cart.setCartQty('P1', 'L', 999)
  assert.equal(cart.getCart()[1].quantity, 20)
  cart.removeFromCart('P1', 'M')
  assert.deepEqual(cart.getCart(), [{ id: 'P1', size: 'L', quantity: 20 }])
  cart.clearCart()
  assert.deepEqual(cart.getCart(), [])
})

test('cart ignores corrupted storage and never stores prices', () => {
  memory.set('shopping-bag-cart', '{not json')
  cart.clearCart()
  assert.deepEqual(cart.getCart(), [])
  cart.addToCart({ id: 'P9', size: '', quantity: 1 })
  const stored = JSON.parse(memory.get('shopping-bag-cart'))
  assert.deepEqual(Object.keys(stored[0]).sort(), ['id', 'quantity', 'size'])
  cart.clearCart()
})
