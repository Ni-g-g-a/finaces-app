import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { X } from 'lucide-react'

export default function AddTransactionModal({ buckets, onClose, onSaved }) {
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    description: '',
    bucket_id: '',
    date: new Date().toISOString().split('T')[0],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function save() {
    if (!form.amount || isNaN(parseFloat(form.amount))) {
      setError('Enter a valid amount')
      return
    }
    setSaving(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    const amount = parseFloat(form.amount)

    const { error: insertError } = await supabase.from('transactions').insert({
      user_id: user.id,
      type: form.type,
      amount,
      description: form.description,
      merchant: form.description,
      bucket_id: form.bucket_id || null,
      date: form.date,
      source: 'manual',
    })

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    // Update bucket balance
    if (form.bucket_id) {
      const delta = form.type === 'income' ? amount : -amount
      await supabase.rpc('adjust_bucket_balance', { p_bucket_id: form.bucket_id, p_delta: delta })
    }

    setSaving(false)
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-[480px] mx-auto bg-zinc-900 rounded-t-3xl p-6 pb-10" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Add Transaction</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
        </div>

        {/* Type toggle */}
        <div className="flex bg-zinc-800 rounded-xl p-1 mb-4">
          {[['expense','Expense'],['income','Income']].map(([v, l]) => (
            <button
              key={v}
              onClick={() => set('type', v)}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                form.type === v
                  ? v === 'expense' ? 'bg-red-600 text-white' : 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-500'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Amount */}
        <div className="relative mb-3">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-semibold">PLN</span>
          <input
            type="number"
            inputMode="decimal"
            value={form.amount}
            onChange={e => set('amount', e.target.value)}
            placeholder="0.00"
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-16 pr-4 py-3.5 text-white text-xl font-bold placeholder-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        <input
          type="text"
          value={form.description}
          onChange={e => set('description', e.target.value)}
          placeholder="Description (e.g. Biedronka)"
          className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors mb-3"
        />

        <select
          value={form.bucket_id}
          onChange={e => set('bucket_id', e.target.value)}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-300 focus:outline-none focus:border-emerald-500 transition-colors mb-3"
        >
          <option value="">No bucket</option>
          {buckets.map(b => (
            <option key={b.id} value={b.id}>{b.icon || '💼'} {b.name}</option>
          ))}
        </select>

        <input
          type="date"
          value={form.date}
          onChange={e => set('date', e.target.value)}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors mb-4"
        />

        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

        <button
          onClick={save}
          disabled={saving}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold py-3 rounded-xl transition-colors"
        >
          {saving ? 'Saving…' : 'Save transaction'}
        </button>
      </div>
    </div>
  )
}
