export const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '919514732936'
export { SHOP_NAME } from './site.js'

export const CATEGORIES = [
  { key: 'All', label: 'All', description: 'Everyday fashion and accessories for the whole family.' },
  { key: 'Women', label: 'Women', description: 'Kurtis, dresses and everyday wear for women.' },
  { key: 'Men', label: 'Men', description: 'Shirts and casual wear for men.' },
  { key: 'Kids', label: 'Kids', description: 'Comfortable everyday clothing for kids.' },
  { key: 'Accessories', label: 'Accessories', description: 'Bags, sunglasses and everyday accessories.' },
]

export function categoryByKey(key) {
  return CATEGORIES.find((c) => c.key === key)
}

export const MAX_QTY = 10

export function clampQty(value, stock) {
  const max = Math.max(1, Math.min(MAX_QTY, Number(stock) || 0))
  const n = parseInt(value, 10)
  if (!n || n < 1) return 1
  return Math.min(n, max)
}

export function displayPhone(number = WHATSAPP_NUMBER) {
  const d = String(number).replace(/\D/g, '').slice(-10)
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`
}

export function discountPercent(price, original) {
  if (!original || original <= price) return 0
  return Math.round(((original - price) / original) * 100)
}

export function formatPrice(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN')
}

// Returns an error message, or null if everything is valid
export function validateOrder({ customer_name, mobile, address, pincode }) {
  if (!customer_name.trim()) return 'Please enter your name.'
  if (!/^[6-9]\d{9}$/.test(mobile)) return 'Please enter a valid 10-digit mobile number.'
  if (address.trim().length < 10) return 'Please enter your full address.'
  if (!/^\d{6}$/.test(pincode)) return 'Please enter a valid 6-digit pincode.'
  return null
}

export function buildWhatsAppMessage(product, order) {
  const lines = []
  // Image link first: WhatsApp shows it as a picture preview in the chat
  if (product.image_url) lines.push(product.image_url, '')
  lines.push(
    '🛒 *New Order*',
    '',
    `Product ID: ${product.id}`,
    `Product: ${product.name}`,
    `Size: ${product.size || '-'}`,
    `Quantity: ${product.quantity}`,
    `Unit price: ${formatPrice(product.price)}`,
    `Total: ${formatPrice(product.total)}`,
    '',
    `Customer: ${order.customer_name}`,
    `Mobile: ${order.mobile}`,
    `Address: ${order.address}`,
    `Pincode: ${order.pincode}`,
    '',
    `Order ID: ${order.id}`
  )
  return lines.join('\n')
}

export function whatsappUrl(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
}

// Case-insensitive search over name, description, category, badge and size
export function matchesSearch(product, query) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return true
  return [product.name, product.description, product.category, product.badge, product.size].some((v) =>
    String(v || '').toLowerCase().includes(q)
  )
}
