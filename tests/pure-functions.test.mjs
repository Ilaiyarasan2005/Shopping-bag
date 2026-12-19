// Unit tests for pure helper functions. Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// Load src/lib/utils.js without Vite: replace import.meta.env and the site.js re-export
const here = dirname(fileURLToPath(import.meta.url))
let src = readFileSync(join(here, '..', 'src', 'lib', 'utils.js'), 'utf8')
src = src
  .replace(/import\.meta\.env\.VITE_WHATSAPP_NUMBER \|\| '919514732936'/, "'919514732936'")
  .replace("export { SHOP_NAME } from './site.js'", "export const SHOP_NAME = 'Shopping Bag'")
const u = await import('data:text/javascript,' + encodeURIComponent(src))

test('validateOrder accepts a correct order', () => {
  assert.equal(u.validateOrder({ customer_name: 'Ravi', mobile: '9876543210', address: '12 Main Street, Salem', pincode: '636001' }), null)
})

test('validateOrder rejects bad mobile, pincode, address and name', () => {
  const base = { customer_name: 'Ravi', mobile: '9876543210', address: '12 Main Street, Salem', pincode: '636001' }
  assert.match(u.validateOrder({ ...base, mobile: '1234567890' }), /mobile/)
  assert.match(u.validateOrder({ ...base, mobile: '98765' }), /mobile/)
  assert.match(u.validateOrder({ ...base, pincode: '12345' }), /pincode/)
  assert.match(u.validateOrder({ ...base, address: 'short' }), /address/)
  assert.match(u.validateOrder({ ...base, customer_name: '   ' }), /name/)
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

test('WhatsApp message puts the product image first and includes quantity and total', () => {
  const msg = u.buildWhatsAppMessage(
    { id: 'P1', name: 'Kurti', size: 'M', price: 599, quantity: 2, total: 1198, image_url: 'https://img.example/p.jpg' },
    { id: 'o1', customer_name: 'Ravi', mobile: '9876543210', address: '12 Main Street, Salem', pincode: '636001' }
  )
  assert.ok(msg.startsWith('https://img.example/p.jpg'))
  assert.match(msg, /Quantity: 2/)
  assert.match(msg, /Total: ₹1,198/)
  assert.match(msg, /Order ID: o1/)
  assert.ok(msg.includes('\n'))
})

test('WhatsApp message works without an image', () => {
  const msg = u.buildWhatsAppMessage(
    { id: 'P1', name: 'Kurti', size: '', price: 599, quantity: 1, total: 599, image_url: '' },
    { id: 'o1', customer_name: 'Ravi', mobile: '9876543210', address: '12 Main Street, Salem', pincode: '636001' }
  )
  assert.ok(msg.startsWith('🛒 *New Order*'))
  assert.match(msg, /Size: -/)
})

test('whatsappUrl encodes the message text', () => {
  const url = u.whatsappUrl('Hi & bye')
  assert.equal(url, 'https://wa.me/919514732936?text=Hi%20%26%20bye')
})

test('matchesSearch finds products by name, category, badge, size and description', () => {
  const p = { name: 'Elegant Floral Kurti', description: 'Soft cotton', category: 'Women', badge: 'Bestseller', size: 'S,M,L' }
  assert.equal(u.matchesSearch(p, ''), true)
  assert.equal(u.matchesSearch(p, '   '), true)
  assert.equal(u.matchesSearch(p, 'floral'), true)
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
