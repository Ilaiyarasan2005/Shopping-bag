import { useSyncExternalStore } from 'react'

// Cart is stored in the browser as: [{ id, size, quantity }].
// No prices are stored here. Prices and stock are always read from the database.
const KEY = 'shopping-bag-cart'
const MAX_LINE_QTY = 20
const listeners = new Set()
let cache = null

function read() {
  try {
    const parsed = JSON.parse(globalThis.localStorage?.getItem(KEY) || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((i) => i && typeof i.id === 'string' && Number.isInteger(i.quantity) && i.quantity > 0)
      : []
  } catch {
    return []
  }
}

export function getCart() {
  if (!cache) cache = read()
  return cache
}

function write(items) {
  cache = items
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(items))
  } catch {
    // Storage full or blocked: the cart still works for this page visit
  }
  listeners.forEach((fn) => fn())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function addToCart({ id, size = '', quantity = 1 }) {
  const items = [...getCart()]
  const idx = items.findIndex((i) => i.id === id && i.size === size)
  if (idx >= 0) {
    items[idx] = { ...items[idx], quantity: Math.min(MAX_LINE_QTY, items[idx].quantity + quantity) }
  } else {
    items.push({ id, size, quantity: Math.min(MAX_LINE_QTY, quantity) })
  }
  write(items)
}

export function setCartQty(id, size, quantity) {
  const q = Math.max(1, Math.min(MAX_LINE_QTY, quantity))
  write(getCart().map((i) => (i.id === id && i.size === size ? { ...i, quantity: q } : i)))
}

export function removeFromCart(id, size) {
  write(getCart().filter((i) => !(i.id === id && i.size === size)))
}

export function clearCart() {
  write([])
}

export function useCart() {
  return useSyncExternalStore(subscribe, getCart, getCart)
}
