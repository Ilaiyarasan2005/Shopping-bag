import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../lib/utils'

const STATUSES = ['pending', 'confirmed', 'packed', 'delivered', 'cancelled']

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [msg, setMsg] = useState('')

  async function load() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setMsg(error.message)
    else setOrders(data)
  }

  useEffect(() => {
    load()
  }, [])

  async function setStatus(id, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    if (error) setMsg(error.message)
    else setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)))
  }

  return (
    <div>
      <div className="row-actions" style={{ marginBottom: 16 }}>
        <button className="btn-ghost small" onClick={load}>Refresh</button>
      </div>
      {msg && <p className="error">{msg}</p>}
      {!orders.length && !msg && <p className="notice">No orders yet.</p>}

      {orders.map((o) => (
        <div className="order-card" key={o.id}>
          <div className="order-top">
            <strong>{o.product_name || o.product_id}</strong>
            <span>{formatPrice(o.amount)}</span>
          </div>
          <div className="muted">
            {o.product_id} {o.size && `· ${o.size}`} · Qty {o.quantity || 1} · Qty {o.quantity} · {new Date(o.created_at).toLocaleString('en-IN')}
          </div>
          <div>{o.customer_name}</div>
          <div>
            <a href={`https://wa.me/91${o.mobile}`} target="_blank" rel="noreferrer">{o.mobile}</a>
          </div>
          <div className="muted">{o.address}, {o.pincode}</div>
          <label className="status-row">
            Status
            <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      ))}
    </div>
  )
}
