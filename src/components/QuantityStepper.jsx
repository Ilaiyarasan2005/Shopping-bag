export default function QuantityStepper({ value, max, onChange }) {
  return (
    <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1}
        className="w-11 h-11 text-lg font-semibold hover:bg-slate-100 disabled:opacity-30">−</button>
      <span aria-live="polite" className="w-12 text-center font-bold">{value}</span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}
        className="w-11 h-11 text-lg font-semibold hover:bg-slate-100 disabled:opacity-30">+</button>
    </div>
  )
}
