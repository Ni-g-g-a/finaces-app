import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Plus, TrendingUp, TrendingDown } from 'lucide-react'
import AddTransactionModal from '../components/AddTransactionModal'

export default function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [buckets, setBuckets] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'income' | 'expense'

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const [txRes, bkRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', user.id).order('date', { ascending: false }).order('created_at', { ascending: false }).limit(200),
      supabase.from('buckets').select('id, name, color, icon').eq('user_id', user.id),
    ])
    setTransactions(txRes.data || [])
    setBuckets(bkRes.data || [])
    setLoading(false)
  }

  const bucketMap = Object.fromEntries(buckets.map(b => [b.id, b]))
  const fmt = n => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n)

  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.type === filter)

  // Group by date
  const grouped = filtered.reduce((acc, tx) => {
    const key = tx.date
    if (!acc[key]) acc[key] = []
    acc[key].push(tx)
    return acc
  }, {})

  const dateLabel = d => {
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    if (d === today) return 'Today'
    if (d === yesterday) return 'Yesterday'
    return new Date(d).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })
  }

  return (
    <div className="px-4 pt-12 pb-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-white">History</h1>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-4 py-2 rounded-xl transition-colors">
          <Plus size={16} strokeWidth={2.5} /> Add
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex bg-zinc-900 rounded-xl p-1 mb-5">
        {[['all','All'],['income','Income'],['expense','Expenses']].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${filter === v ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => <div key={i} className="bg-zinc-900 rounded-2xl h-16 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-zinc-500 text-sm mt-12">No transactions yet</div>
      ) : (
        <div className="space-y-5">
          {Object.entries(grouped).map(([date, txs]) => (
            <div key={date}>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">{dateLabel(date)}</p>
              <div className="space-y-2">
                {txs.map(tx => {
                  const bucket = tx.bucket_id ? bucketMap[tx.bucket_id] : null
                  return (
                    <div key={tx.id} className="bg-zinc-900 rounded-2xl px-4 py-3 flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-950' : 'bg-red-950'}`}>
                        {tx.type === 'income'
                          ? <TrendingUp size={16} className="text-emerald-400" />
                          : <TrendingDown size={16} className="text-red-400" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{tx.merchant || tx.description || 'Transaction'}</p>
                        {bucket && (
                          <p className="text-xs mt-0.5" style={{ color: bucket.color || '#6b7280' }}>
                            {bucket.icon} {bucket.name}
                          </p>
                        )}
                      </div>
                      <p className={`font-semibold text-sm flex-shrink-0 ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddTransactionModal buckets={buckets} onClose={() => setShowAdd(false)} onSaved={load} />}
    </div>
  )
}
