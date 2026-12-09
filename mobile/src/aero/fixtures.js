import response from './fixtures/restaurants.json';
import detail from './fixtures/restaurant-detail.json';

export const demo = response.data;
export const route = { id: 'local-taste-trail', name: 'Rasa-rasa Yogyakarta', version: 1, stops: [demo[1], demo[3], demo[0]] };
const worst = [
  { ...demo[0], id: 90001, name: 'Rumah Makan Keluarga Wiśniewska-Kowalczyk dan Dapur Nusantara Yogyakarta', address: 'Jalan Keluarga Besar Nomor 1284, Kawasan Kuliner Sisi Timur, Yogyakarta', price_range: { min: 12345678, max: 12345678, currency: 'IDR' }, distance_km: 12.5 },
  { ...demo[1], id: 90002, name: '王秀英 茶館 🍵', address: null, price_range: { min: 0, max: 0, currency: 'IDR' }, distance_km: 0 },
  { ...demo[2], id: 90003, name: 'J', city: null, address: null, opening_hours: null, price_range: null },
];
export function dataset(mode) {
  if (mode === 'Worst case') return worst;
  if (mode === 'Empty') return [];
  if (mode === 'One') return demo.slice(0, 1);
  if (mode === '1,000 rows') return Array.from({ length: 1000 }, (_, i) => ({ ...demo[i % demo.length], id: 10000 + i, name: `${demo[i % demo.length].name} ${i + 1}` }));
  return demo;
}
export function mockDetail(id, mode) {
  if (id === detail.data.id) return detail.data;
  const item = dataset(mode).find(r => r.id === id) || demo.find(r => r.id === id);
  return item ? { ...item, menus: [] } : null;
}

