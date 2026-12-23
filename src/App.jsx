import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import ProductPage from './pages/ProductPage'
import BuyPage from './pages/BuyPage'
<<<<<<< HEAD
import BagPage from './pages/BagPage'
import OrderPage from './pages/OrderPage'
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
import CategoryPage from './pages/CategoryPage'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/category/:key" element={<CategoryPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/buy/:id" element={<BuyPage />} />
<<<<<<< HEAD
          <Route path="/bag" element={<BagPage />} />
          <Route path="/order" element={<OrderPage />} />
=======
>>>>>>> 9d7d527f211bf632ef5428eb6bc8ab184894dca3
        </Route>
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  )
}
