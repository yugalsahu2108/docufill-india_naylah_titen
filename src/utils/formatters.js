const ones = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
]

const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function belowHundred(number) {
  if (number < 20) return ones[number]
  return `${tens[Math.floor(number / 10)]}${number % 10 ? ` ${ones[number % 10]}` : ''}`
}

function belowThousand(number) {
  if (number < 100) return belowHundred(number)
  const rest = number % 100
  return `${ones[Math.floor(number / 100)]} Hundred${rest ? ` ${belowHundred(rest)}` : ''}`
}

export function amountToIndianWords(value) {
  const rawValue = String(value).replaceAll(',', '').trim()
  if (!rawValue) return ''
  const parsed = Number(rawValue)
  if (!Number.isFinite(parsed) || parsed < 0) return ''

  const rupees = Math.floor(parsed)
  const paise = Math.round((parsed - rupees) * 100)
  if (rupees === 0 && paise === 0) return 'Zero Rupees Only'

  const chunks = [
    { amount: Math.floor(rupees / 10000000), label: 'Crore' },
    { amount: Math.floor((rupees % 10000000) / 100000), label: 'Lakh' },
    { amount: Math.floor((rupees % 100000) / 1000), label: 'Thousand' },
    { amount: rupees % 1000, label: '' },
  ]

  const words = chunks
    .filter(({ amount }) => amount)
    .map(({ amount, label }) => `${belowThousand(amount)}${label ? ` ${label}` : ''}`)
    .join(' ')

  const paiseWords = paise ? ` and ${belowHundred(paise)} Paise` : ''
  return `${words || 'Zero'} Rupees${paiseWords} Only`
}

export function formatDate(dateValue) {
  if (!dateValue) return ''
  const date = dateValue instanceof Date ? dateValue : new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

export function formattedRupees(value) {
  const rawValue = String(value).replaceAll(',', '').trim()
  if (!rawValue) return ''
  const parsed = Number(rawValue)
  if (!Number.isFinite(parsed)) return ''
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(parsed)
}
