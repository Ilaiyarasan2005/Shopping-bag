import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AdminOrders from './AdminOrders'
import AdminProducts from './AdminProducts'
import AdminBanners from './AdminBanners'
import { useSeo } from '../lib/seo'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('checking') // checking | ok | denied
  const [tab, setTab] = useState('orders')

  useSeo({ title: 'Admin | Shopping Bag', description: 'Admin dashboard', path: '/admin', noindex: true })

  useEffect(() => {
    let cancelled = false
    async function check() {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        navigate('/admin', { replace: true })
        return
      }
      // Database check: only rows in the admins table return true
      const { data: isAdmin, error } = await supabase.rpc('is_admin')
      if (cancelled) return
      if (error || !isAdmin) {
        setStatus('denied')
      } else {
        setStatus('ok')
      }
    }
    check()
    return () => {
      cancelled = true
    }
  }, [navigate])

  async function logout() {
    await supabase.auth.signOut()
    navigate('/admin', { replace: true })
  }

  if (status === 'checking') return <p className="notice">Checking access…</p>

  if (status === 'denied') {
    return (
      <div className="admin">
        <h1 className="page-title">Access denied</h1>
        <p className="muted">This account does not have admin access.</p>
        <button className="btn-ghost" onClick={logout}>Sign out</button>
      </div>
    )
  }

  return (
    <div className="admin">
      <div className="admin-head">
        <h1 className="page-title">Admin</h1>
        <button className="btn-ghost" onClick={logout}>Logout</button>
      </div>

      <nav className="tabs">
        <button className={tab === 'orders' ? 'tab active' : 'tab'} onClick={() => setTab('orders')}>
          Orders
        </button>
        <button className={tab === 'products' ? 'tab active' : 'tab'} onClick={() => setTab('products')}>
          Products
        </button>
        <button className={tab === 'banners' ? 'tab active' : 'tab'} onClick={() => setTab('banners')}>
          Banners
        </button>
      </nav>

      {tab === 'orders' && <AdminOrders />}
      {tab === 'products' && <AdminProducts />}
      {tab === 'banners' && <AdminBanners />}
    </div>
  )
}
