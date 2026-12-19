import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const EMPTY = { title: '', link_url: '', image_url: '', is_active: true }

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export default function AdminBanners() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [file, setFile] = useState(null)
  const [filePreview, setFilePreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [isError, setIsError] = useState(false)

  async function load() {
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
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

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    setIsError(false)
    try {
      // A selected file is uploaded and used. Otherwise the pasted image link is used.
      let image_url = form.image_url.trim()
      if (file) {
        const ext = file.name.split('.').pop().toLowerCase()
        const path = `banner-${Date.now()}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from('banners')
          .upload(path, file, { contentType: file.type })
        if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`)
        image_url = supabase.storage.from('banners').getPublicUrl(path).data.publicUrl
      }
      if (!image_url) throw new Error('Choose an image file or paste an https image link.')
      if (!isHttpsUrl(image_url)) throw new Error('Image link must start with https://')

      const link_url = form.link_url.trim()
      if (link_url && !isHttpsUrl(link_url)) throw new Error('Banner link must start with https:// (or leave it empty).')

      const { error } = await supabase.from('banners').insert({
        image_url,
        title: form.title.trim(),
        link_url,
        is_active: form.is_active,
      })
      if (error) throw new Error(error.message)

      setMsg('Banner added. It shows on the homepage (newest active banner first).')
      setForm(EMPTY)
      setFile(null)
      load()
    } catch (err) {
      setMsg(err.message)
      setIsError(true)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(b) {
    const { error } = await supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id)
    if (error) {
      setMsg(error.message)
      setIsError(true)
    } else {
      load()
    }
  }

  async function remove(b) {
    if (!window.confirm('Delete this banner?')) return
    const { error } = await supabase.from('banners').delete().eq('id', b.id)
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
        <h2>New banner</h2>
        <fieldset className="border border-slate-200 rounded-lg p-4 grid gap-3">
          <legend className="px-1 text-sm font-semibold">Banner image</legend>
          <p className="muted">Upload a file, or paste an image link. A selected file is used instead of the link.</p>
          <label>
            Upload image (JPG, PNG, WebP or GIF, max 5 MB)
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
            <input name="image_url" type="url" value={form.image_url} onChange={update} placeholder="https://example.com/banner.jpg" disabled={!!file} />
          </label>
          <div className="w-full aspect-[21/9] rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
            {previewSrc ? <img src={previewSrc} alt="Banner preview" className="w-full h-full object-cover" /> : <span className="muted">No image</span>}
          </div>
        </fieldset>
        <label>
          Title on banner (optional)
          <input name="title" value={form.title} onChange={update} maxLength={80} />
        </label>
        <label>
          Click link (https://…, optional)
          <input name="link_url" type="url" value={form.link_url} onChange={update} placeholder="https://your-domain.com/category/Women" />
        </label>
        <label className="checkbox">
          <input name="is_active" type="checkbox" checked={form.is_active} onChange={update} />
          Show on homepage
        </label>
        {msg && <p className={isError ? 'error' : 'success'}>{msg}</p>}
        <div className="row-actions">
          <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add banner'}</button>
        </div>
      </form>

      <div>
        <h2>Banners ({items.length})</h2>
        {items.length === 0 && <p className="muted">No banners yet. The homepage shows the default hero.</p>}
        {items.map((b) => (
          <div className="item-row" key={b.id}>
            <div className="flex items-center gap-3 min-w-0">
              <img src={b.image_url} alt="" className="w-20 h-12 object-cover rounded border border-slate-200" />
              <div className="min-w-0">
                <strong className="truncate block">{b.title || 'Untitled banner'}</strong>
                <div className="muted">{b.is_active ? 'Showing' : 'Hidden'}</div>
              </div>
            </div>
            <div className="row-actions">
              <button className="btn-ghost small" onClick={() => toggle(b)}>{b.is_active ? 'Hide' : 'Show'}</button>
              <button className="btn-ghost small" onClick={() => remove(b)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
