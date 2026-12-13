export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount))
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`
}

export function createFoodPlaceholder(title: string): string {
  const initials = title
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" rx="16" fill="#FFEEDD"/><circle cx="160" cy="112" r="46" fill="#F2A93B" opacity="0.35"/><text x="160" y="124" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="700" fill="#452B00">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function generateRandomQrToken(tableNumber: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let suffix = ''
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]
  }
  const padded = String(tableNumber).padStart(2, '0')
  return `MDW-M${padded}-${suffix}`
}
