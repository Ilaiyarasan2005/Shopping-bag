import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../lib/utils'

const EMPTY = {
  id: '',
  name: '',
  description: '',
  price: '',
  original_price: '',
  size: '',
  sizes: [],
  custom_sizes: '',
  stock: '1',
  is_active: true,
  image_url: '',
  category: '',
  badge: '',
}

const CATEGORY_OPTIONS = ['Women', 'Men', 'Kids', 'Accessories']
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size']
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

// products.size is stored as comma-separated text, e.g. "S,M,L"
function splitSizes(value) {
  return (value || '').split(',').map((x) => x.trim()).filter(Boolean)
}

function joinSizes(checked, custom) {
  const all = [...checked, ...splitSizes(custom)]
  return [...new Set(all)].join(',')
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export default function AdminProducts() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [file, setFile] = useState(null)
  const [filePreview, setFilePreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [isError, setIsError] = useState(false)

  async function load() {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (error) {
      setMsg(error.message)
      setIsError(true)
    } else {
      setItems(data)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Preview for a selected file; the object URL is released when the file changes
  useEffect(() => {
    if (!file) {
      setFilePreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setFilePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function update(e) {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  function toggleSize(value) {
    setForm((f) => ({
      ...f,
      sizes: f.sizes.includes(value) ? f.sizes.filter((x) => x !== value) : [...f.sizes, value],
    }))
  }

  function pickFile(e) {
    const chosen = e.target.files[0]
    e.target.value = ''
    if (!chosen) return
    if (!IMAGE_TYPES.includes(chosen.type)) {
      setMsg('Please choose a JPG, PNG, WebP or GIF image.')
      setIsError(true)
      return
    }
    if (chosen.size > MAX_IMAGE_BYTES) {
      setMsg('Image must be 5 MB or smaller.')
      setIsError(true)
      return
    }
    setMsg('')
    setIsError(false)
    setFile(chosen)
  }

  function startEdit(p) {
    setEditingId(p.id)
    setFile(null)
    setMsg('')
    setIsError(false)
    setForm({
      id: p.id,
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      original_price: p.original_price ? String(p.original_price) : '',
      sizes: splitSizes(p.size).filter((x) => SIZE_OPTIONS.includes(x)),
      custom_sizes: splitSizes(p.size).filter((x) => !SIZE_OPTIONS.includes(x)).join(', '),
      stock: String(p.stock),
      is_active: p.is_active,
      image_url: p.image_url || '',
      category: p.category || '',
      badge: p.badge || '',
    })
  }

  function reset() {
    setEditingId(null)
    setForm(EMPTY)
    setFile(null)
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setIsError(false)
    try {
      const newId = form.id.trim().toUpperCase()
      if (!editingId && !/^[A-Za-z0-9_-]{1,40}$/.test(newId)) {
        throw new Error('Product ID can only use letters, numbers, dash and underscore (max 40).')
      }
      if (!Number.isInteger(Number(form.price)) || Number(form.price) < 0) {
        throw new Error('Price must be a whole number of rupees.')
      }
      if (form.original_price && Number(form.original_price) < Number(form.price)) {
        throw new Error('Original price must be equal to or higher than the selling price.')
      }
      if (!form.category) {
        throw new Error('Please select a category.')
      }

      // Image: a selected file is uploaded and used. Otherwise the pasted link is used.
      const link = form.image_url.trim()
      if (!file && link && !isHttpsUrl(link)) {
        throw new Error('Image link must start with https://')
      }

      let image_url = link
      if (file) {
        const ext = file.name.split('.').pop().toLowerCase()
        const path = `${(editingId || newId)}-${Date.now()}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('products')
          .upload(path, file, { contentType: file.type })
        if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`)
        image_url = supabase.storage.from('products').getPublicUrl(path).data.publicUrl
      }

      const row = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        original_price: form.original_price ? Number(form.original_price) : null,
        size: joinSizes(form.sizes, form.custom_sizes),
        stock: Number(form.stock),
        is_active: form.is_active,
        image_url,
        category: form.category,
        badge: form.badge.trim(),
      }

      const result = editingId
        ? await supabase.from('products').update(row).eq('id', editingId)
        : await supabase.from('products').insert({ id: newId, ...row })
      if (result.error) throw new Error(result.error.message)

      setMsg(editingId ? 'Product updated.' : 'Product added.')
      reset()
      load()
    } catch (err) {
      setMsg(err.message)
      setIsError(true)
    } finally {
      setBusy(false)
    }
  }

  async function remove(id) {
    if (!window.confirm(`Delete product ${id}? This cannot be undone.`)) return
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) {
      setMsg(error.message)
      setIsError(true)
    } else {
      load()
    }
  }

  const previewSrc = filePreview || form.image_url.trim()

  return (
    <div className="admin-grid">
      <form className="form" onSubmit={save}>
        <h2>{editingId ? `Edit ${editingId}` : 'New product'}</h2>

        <label>
          Product ID
          <input name="id" value={form.id} onChange={update} disabled={!!editingId} placeholder="P1027" pattern="[A-Za-z0-9_-]{1,40}" required />
        </label>
        <label>
          Name
          <input name="name" value={form.name} onChange={update} required />
        </label>
        <label>
          Price (₹)
          <input name="price" type="number" min="0" step="1" value={form.price} onChange={update} required />
        </label>
        <label>
          Original price (₹, optional, shows strikethrough)
          <input name="original_price" type="number" min="0" step="1" value={form.original_price} onChange={update} />
        </label>
        <label>
          Category
          <select name="category" value={form.category} onChange={update} required>
            <option value="">Select category</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Badge (optional)
          <input name="badge" value={form.badge} onChange={update} placeholder="New / Bestseller / Popular" />
        </label>
        <fieldset className="border border-slate-200 rounded-lg p-4 grid gap-2">
          <legend className="px-1 text-sm font-semibold">Sizes available</legend>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((opt) => {
              const on = form.sizes.includes(opt)
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleSize(opt)}
                  aria-pressed={on}
                  className={`px-3 py-1.5 rounded-lg text-sm border ${on ? 'bg-brand-ink text-white border-brand-ink' : 'bg-white border-slate-300'}`}
                >
                  {opt}
                </button>
              )
            })}
          </div>
          <label>
            Other sizes (comma separated, optional)
            <input name="custom_sizes" value={form.custom_sizes} onChange={update} placeholder="e.g. 4-5 Years, 6-7 Years" />
          </label>
          <p className="muted">Customers pick one size. Stock is shared across all sizes of this product.</p>
        </fieldset>
        <label>
          Stock
          <input name="stock" type="number" min="0" value={form.stock} onChange={update} />
        </label>
        <label>
          Description
          <textarea name="description" rows={4} value={form.description} onChange={update} />
        </label>

        <fieldset className="border border-slate-200 rounded-lg p-4 grid gap-3">
          <legend className="px-1 text-sm font-semibold">Product image</legend>
          <p className="muted">Upload a file, or paste an image link. If you upload a file, it is used instead of the link.</p>

          <label>
            Upload image file (JPG, PNG, WebP or GIF, max 5 MB)
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickFile} />
          </label>
          {file && (
            <div className="row-actions">
              <span className="muted">Selected: {file.name}</span>
              <button type="button" className="btn-ghost small" onClick={() => setFile(null)}>Remove file</button>
            </div>
          )}

          <label>
            Or image link (https://…)
            <input
              name="image_url"
              type="url"
              value={form.image_url}
              onChange={update}
              placeholder="https://example.com/photo.jpg"
              disabled={!!file}
            />
          </label>

          <div className="w-32 h-32 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
            {previewSrc ? (
              <img src={previewSrc} alt="Product preview" className="w-full h-full object-cover" />
            ) : (
              <span className="muted">No image</span>
            )}
          </div>
        </fieldset>

        <label className="checkbox">
          <input name="is_active" type="checkbox" checked={form.is_active} onChange={update} />
          Show on website
        </label>

        {msg && <p className={isError ? 'error' : 'success'}>{msg}</p>}

        <div className="row-actions">
          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Update product' : 'Add product'}
          </button>
          {editingId && (
            <button className="btn-ghost" type="button" onClick={reset}>Cancel</button>
          )}
        </div>
      </form>

      <div>
        <h2>Products ({items.length})</h2>
        {items.map((p) => (
          <div className="item-row" key={p.id}>
            <div>
              <strong>{p.name}</strong>
              <div className="muted">
                {p.id} · {p.category || 'no category'} · {formatPrice(p.price)} · stock {p.stock}
                {!p.is_active && ' · hidden'}
              </div>
            </div>
            <div className="row-actions">
              <button className="btn-ghost small" onClick={() => startEdit(p)}>Edit</button>
              <button className="btn-ghost small" onClick={() => remove(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
