/**
 * Parses mBank CSV export (semicolon-separated, Polish format)
 * Columns: #Operacja;#Data operacji;#Opis operacji;#Tytuł;#Nadawca/Odbiorca;#Numer konta;#Kwota;#Saldo po operacji
 */
export function parseMbankCsv(text) {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)

  // Find the header row
  const headerIndex = lines.findIndex(l =>
    l.includes('#Operacja') || l.includes('#Data operacji') || l.includes('Data operacji')
  )
  if (headerIndex === -1) throw new Error('Nie rozpoznano formatu pliku mBank')

  const dataLines = lines.slice(headerIndex + 1)

  const transactions = []

  for (const line of dataLines) {
    // mBank uses semicolons and wraps fields in quotes sometimes
    const cols = line.split(';').map(c => c.replace(/^"|"$/g, '').trim())
    if (cols.length < 7) continue

    const dateStr = cols[1]   // e.g. "2024-03-15"
    const description = cols[2] || ''
    const title = cols[3] || ''
    const counterparty = cols[4] || ''
    const amountStr = cols[6] // e.g. "-120,50 PLN" or "3 500,00 PLN"

    if (!dateStr || !amountStr) continue

    // Parse amount — remove PLN, spaces, convert comma to dot
    const cleanAmount = amountStr
      .replace(/PLN/g, '')
      .replace(/\s/g, '')
      .replace(',', '.')
    const amount = parseFloat(cleanAmount)
    if (isNaN(amount)) continue

    // Parse date
    const [year, month, day] = dateStr.split('-')
    if (!year || !month || !day) continue
    const date = `${year}-${month}-${day}`

    const merchant = counterparty || title || description

    transactions.push({
      date,
      amount: Math.abs(amount),
      type: amount < 0 ? 'expense' : 'income',
      description: [title, description].filter(Boolean).join(' — ').slice(0, 200),
      merchant: merchant.slice(0, 100),
      source: 'csv',
      mbank_id: `${date}-${amount}-${merchant}`.replace(/\s/g, '').slice(0, 100),
    })
  }

  return transactions
}
