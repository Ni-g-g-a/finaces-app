import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Plus, Pencil, Trash2, X, Check } from 'lucide-react'

const EMOJI_OPTIONS = ['💼','🏖️','🛒','🏠','🚗','📱','💊','🎓','🐕','✈️','🎉','💰','🍕','👗','💪','🎸']
const COLOR_OPTIONS = ['#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#84cc16']

const DEFAULT_BUCKETS = [
  { name: 'Needs', icon: '🏠', color: '#3b82f6' },
  { name: 'Leisure', icon: '🎉', color: '#8b5cf6' },
  { name: 'Trips', icon: '✈️', color: '#f59e0b' },
]

export default function Buckets() {
  const [buckets, setBuckets] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', icon: '💼', color: '#10b981', target_amount: '' })
  const [deleteId, setDeleteId] = useState(null)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('buckets').select('*').eq('user_id', user.id).order('created_at')

    // Seed default buckets if none exist
    if (data && data.length === 0) {
      for (const b of DEFAULT_BUCKETS) {
        await supabase.from('buckets').insert({ ...b, user_id: user.id, current_amount: 0 })
      }
      const { data: seeded } = await supabase.from('buckets').select('*').eq('user_id', user.id).order('created_at')
      setBuckets(seeded || [])
    } else {
      setBuckets(data || [])
    }
    setLoading(false)
  }

  function openAdd() {
    setForm({ name: '', icon: '💼', color: '#10b981', target_amount: '' })
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(bucket) {
    setForm({ name: bucket.name, icon: bucket.icon || '💼', color: bucket.color || '#10b981', target_amount: bucket.target_amount || '' })
    setEditingId(bucket.id)
    setShowForm(true)
  }

  async function save() {
    if (!form.name.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    const payload = {
      name: form.name.trim(),
      icon: form.icon,
      color: form.color,
      target_amount: form.target_amount ? parseFloat(form.target_amount) : null,
      user_id: user.id,
    }
    if (editingId) {
      await supabase.from('buckets').update(payload).eq('id', editingId)
    } else {
      await supabase.from('buckets').insert({ ...payload, current_amount: 0 })
    }
    setShowForm(false)
    load()
  }

  async function deleteBucket(id) {
    await supabase.from('buckets').delete().eq('id', id)
    setDeleteId(null)
    load()
  }

  const fmt = n => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n)

  return (
    <div className="px-4 pt-12 pb-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Buckets</h1>
        <button onClick={openAdd} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-4 py-2 rounded-xl transition-colors">
          <Plus size={16} strokeWidth={2.5} /> Add
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="bg-zinc-900 rounded-2xl h-24 animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {buckets.map(bucket => {
            const pct = bucket.target_amount > 0
              ? Math.min(100, (bucket.current_amount / bucket.target_amount) * 100)
              : null
            return (
              <div key={bucket.id} className="bg-zinc-900 rounded-2xl p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: `${bucket.color}22` }}>
                      {bucket.icon || '💼'}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{bucket.name}</p>
                      <p className="text-2xl font-bold mt-0.5" style={{ color: bucket.color || '#10b981' }}>
                        {fmt(bucket.current_amount)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(bucket)} className="p-2 text-zinc-500 hover:text-zinc-200 transition-colors">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => setDeleteId(bucket.id)} className="p-2 text-zinc-500 hover:text-red-400 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {pct !== null && (
                  <div className="mt-3">
                    <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: bucket.color || '#10b981' }} />
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{fmt(bucket.current_amount)} of {fmt(bucket.target_amount)} goal</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-[480px] mx-auto bg-zinc-900 rounded-t-3xl p-6 pb-10" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">{editingId ? 'Edit Bucket' : 'New Bucket'}</h2>
              <button onClick={() => setShowForm(false)} className="text-zinc-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            {/* Emoji picker */}
            <div className="flex flex-wrap gap-2 mb-4">
              {EMOJI_OPTIONS.map(e => (
                <button
                  key={e}
                  onClick={() => setForm(f => ({ ...f, icon: e }))}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${form.icon === e ? 'bg-zinc-700 ring-2 ring-emerald-400' : 'bg-zinc-800 hover:bg-zinc-700'}`}
                >
                  {e}
                </button>
              ))}
            </div>

            {/* Colour picker */}
            <div className="flex gap-2 mb-4">
              {COLOR_OPTIONS.map(c => (
                <button
                  key={c}
                  onClick={() => setForm(f => ({ ...f, color: c }))}
                  className="w-8 h-8 rounded-full transition-all"
                  style={{ backgroundColor: c, outline: form.color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }}
                />
              ))}
            </div>

            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Bucket name"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors mb-3"
            />
            <input
              type="number"
              value={form.target_amount}
              onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))}
              placeholder="Goal amount (optional) in PLN"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors mb-4"
            />

            <button
              onClick={save}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold py-3 rounded-xl transition-colors"
            >
              {editingId ? 'Save changes' : 'Create bucket'}
            </button>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-6">
          <div className="bg-zinc-900 rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold text-white mb-2">Delete bucket?</h2>
            <p className="text-zinc-400 text-sm mb-6">Transactions in this bucket will be unassigned, not deleted.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-3 rounded-xl transition-colors">Cancel</button>
              <button onClick={() => deleteBucket(deleteId)} className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold py-3 rounded-xl transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
