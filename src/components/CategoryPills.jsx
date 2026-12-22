import { Link } from 'react-router-dom'
import { CATEGORIES } from '../lib/utils'

export default function CategoryPills({ active = 'All' }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {CATEGORIES.map((c) => {
        const to = c.key === 'All' ? '/#catalog' : `/category/${c.key}`
        const isActive = active === c.key
        return (
          <Link
            key={c.key}
            to={to}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border ${
              isActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
            }`}
          >
            {c.label}
          </Link>
        )
      })}
    </div>
  )
}
