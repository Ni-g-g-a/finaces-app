import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { TrendingUp, TrendingDown, Plus } from 'lucide-react'
import AddTransactionModal from '../components/AddTransactionModal'

export default function Dashboard() {
  const [buckets, setBuckets] = useState([])
  const [summary, setSummary] = useState({ income: 0, expenses: 0 })
  const [showAdd, setShowAdd] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()

    const [bucketsRes, txRes] = await Promise.all([
      supabase.from('buckets').select('*').eq('user_id', user.id).order('created_at'),
      supabase.from('transactions')
        .select('amount, type')
        .eq('user_id', user.id)
        .gte('date', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
    ])

    setBuckets(bucketsRes.data || [])

    const txData = txRes.data || []
    setSummary({
      income: txData.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
      expenses: txData.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
    })
    setLoading(false)
  }

  const totalBalance = buckets.reduce((s, b) => s + Number(b.current_amount), 0)
  const fmt = n => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n)

  const now = new Date()
  const monthName = now.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })

  return (
    <div className="px-4 pt-12 pb-4">
      {/* Header */}
      <div className="mb-6">
        <p className="text-zinc-400 text-sm capitalize">{monthName}</p>
        <h1 className="text-4xl font-bold text-white mt-1">{loading ? '—' : fmt(totalBalance)}</h1>
        <p className="text-zinc-500 text-sm mt-1">Total across all buckets</p>
      </div>

      {/* Income / Expenses this month */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-zinc-900 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-emerald-400" />
            <span className="text-xs text-zinc-400">Income</span>
          </div>
          <p className="text-lg font-semibold text-emerald-400">{fmt(summary.income)}</p>
        </div>
        <div className="bg-zinc-900 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={16} className="text-red-400" />
            <span className="text-xs text-zinc-400">Expenses</span>
          </div>
          <p className="text-lg font-semibold text-red-400">{fmt(summary.expenses)}</p>
        </div>
      </div>

      {/* Buckets quick view */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Buckets</h2>
      </div>

      <div className="space-y-3">
        {loading ? (
          [1,2,3].map(i => (
            <div key={i} className="bg-zinc-900 rounded-2xl p-4 animate-pulse h-20" />
          ))
        ) : buckets.length === 0 ? (
          <div className="bg-zinc-900 rounded-2xl p-6 text-center text-zinc-500 text-sm">
            No buckets yet — go to Budgets to add some
          </div>
        ) : (
          buckets.map(bucket => {
            const pct = bucket.target_amount > 0
              ? Math.min(100, (bucket.current_amount / bucket.target_amount) * 100)
              : 0
            return (
              <div key={bucket.id} className="bg-zinc-900 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{bucket.icon || '💼'}</span>
                    <span className="font-medium text-white">{bucket.name}</span>
                  </div>
                  <span className="text-white font-semibold">{fmt(bucket.current_amount)}</span>
                </div>
                {bucket.target_amount > 0 && (
                  <div>
                    <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: bucket.color || '#10b981' }}
                      />
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{fmt(bucket.target_amount)} goal · {Math.round(pct)}%</p>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* FAB - Add transaction */}
      <button
        onClick={() => setShowAdd(true)}
        className="fixed bottom-24 right-4 w-14 h-14 bg-emerald-500 hover:bg-emerald-400 rounded-full flex items-center justify-center shadow-lg shadow-emerald-900/50 transition-colors z-40"
      >
        <Plus size={24} className="text-zinc-950" strokeWidth={2.5} />
      </button>

      {showAdd && <AddTransactionModal buckets={buckets} onClose={() => setShowAdd(false)} onSaved={load} />}
    </div>
  )
}
