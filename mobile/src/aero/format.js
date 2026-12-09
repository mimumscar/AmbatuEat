export const money = (amount) => Number.isFinite(amount) ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount) : 'Harga belum tersedia';
export function priceRange(range) { return range && Number.isFinite(range.min) ? (range.min === range.max ? money(range.min) : `${money(range.min)} – ${money(range.max)}`) : 'Harga belum tersedia'; }
export const placeName = (name) => name?.replace(/^\[DEMO\]\s*/, '').trim() || 'Nama tempat belum tersedia';
export const distance = (km) => Number.isFinite(km) ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(km)} km garis lurus` : 'Jarak belum tersedia';
