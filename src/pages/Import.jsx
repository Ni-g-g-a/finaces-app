import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { parseMbankCsv } from '../lib/mbankCsv'
import { Upload, FileText, Check, X, AlertCircle } from 'lucide-react'

export default function Import() {
  const [buckets, setBuckets] = useState([])
  const [parsed, setParsed] = useState(null) // array of transactions
  const [assignments, setAssignments] = useState({}) // index -> bucket_id
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState(null) // { imported, skipped }
  const [error, setError] = useState('')
  const fileRef = useRef()

  async function loadBuckets() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('buckets').select('id, name, icon, color').eq('user_id', user.id)
    setBuckets(data || [])
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setResult(null)

    try {
      const text = await file.text()
      const txs = parseMbankCsv(text)
      if (txs.length === 0) throw new Error('No transactions found in file')
      setParsed(txs)
      setAssignments({})
      await loadBuckets()
    } catch (err) {
      setError(err.message)
      setParsed(null)
    }
    // reset input
    e.target.value = ''
  }

  async function importAll() {
    if (!parsed) return
    setImporting(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()

    let imported = 0
    let skipped = 0

    for (let i = 0; i < parsed.length; i++) {
      const tx = parsed[i]
      const bucket_id = assignments[i] || null

      // Try insert — skip if mbank_id already exists (duplicate)
      const { error } = await supabase.from('transactions').insert({
        ...tx,
        user_id: user.id,
        bucket_id,
      })

      if (error) {
        // duplicate key = already imported
        skipped++
      } else {
        imported++
        // Update bucket balance
        if (bucket_id) {
          const delta = tx.type === 'income' ? tx.amount : -tx.amount
          await supabase.rpc('adjust_bucket_balance', { p_bucket_id: bucket_id, p_delta: delta })
        }
      }
    }

    setImporting(false)
    setResult({ imported, skipped })
    setParsed(null)
    setAssignments({})
  }

  const fmt = n => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n)

  return (
    <div className="px-4 pt-12 pb-4">
      <h1 className="text-2xl font-bold text-white mb-2">Import mBank CSV</h1>
      <p className="text-zinc-400 text-sm mb-6">
        In mBank online, go to <strong className="text-zinc-300">Historia → Export → CSV</strong> and upload the file here.
      </p>

      {/* Upload area */}
      <button
        onClick={() => fileRef.current?.click()}
        className="w-full border-2 border-dashed border-zinc-700 hover:border-emerald-500 rounded-2xl p-8 flex flex-col items-center gap-3 transition-colors mb-6 group"
      >
        <Upload size={32} className="text-zinc-500 group-hover:text-emerald-400 transition-colors" />
        <span className="text-zinc-400 group-hover:text-zinc-200 transition-colors text-sm">Tap to select CSV file</span>
      </button>
      <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFile} className="hidden" />

      {error && (
        <div className="flex items-start gap-3 bg-red-950/50 border border-red-900 rounded-2xl p-4 mb-4">
          <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {result && (
        <div className="bg-emerald-950/50 border border-emerald-900 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Check size={18} className="text-emerald-400" />
            <span className="text-emerald-400 font-semibold">Import complete</span>
          </div>
          <p className="text-zinc-400 text-sm">{result.imported} imported · {result.skipped} skipped (already exists)</p>
        </div>
      )}

      {/* Transaction list with bucket assignment */}
      {parsed && parsed.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-zinc-300">{parsed.length} transactions found</p>
            <p className="text-xs text-zinc-500">Assign buckets (optional)</p>
          </div>

          <div className="space-y-2 mb-6 max-h-96 overflow-y-auto">
            {parsed.map((tx, i) => (
              <div key={i} className="bg-zinc-900 rounded-2xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex-1 min-w-0 mr-2">
                    <p className="text-white text-sm truncate">{tx.merchant || tx.description || 'Transaction'}</p>
                    <p className="text-zinc-500 text-xs">{tx.date}</p>
                  </div>
                  <p className={`font-semibold text-sm flex-shrink-0 ${tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                  </p>
                </div>
                <select
                  value={assignments[i] || ''}
                  onChange={e => setAssignments(a => ({ ...a, [i]: e.target.value || null }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">No bucket</option>
                  {buckets.map(b => (
                    <option key={b.id} value={b.id}>{b.icon} {b.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <button
            onClick={importAll}
            disabled={importing}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold py-3 rounded-xl transition-colors"
          >
            {importing ? 'Importing…' : `Import ${parsed.length} transactions`}
          </button>
          <button onClick={() => setParsed(null)} className="w-full mt-2 text-zinc-500 hover:text-zinc-300 text-sm py-2 transition-colors">
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
