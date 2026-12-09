export class ApiError extends Error {
  constructor(message, { status = 0, requestId, retryAt = 0 } = {}) { super(message); this.status = status; this.requestId = requestId; this.retryAt = retryAt; }
}
export function retryAt(value, now = Date.now()) {
  if (!value) return now + 30000;
  return /^\d+$/.test(value) ? now + Number(value) * 1000 : Math.max(now, Date.parse(value) || now + 30000);
}
export function errorMessage(status) {
  return ({ 400: 'Pencarian belum bisa diproses. Coba kata yang lebih pendek.', 401: 'Katalog memerlukan akses. Hubungi pengelola aplikasi.', 403: 'Akses dari aplikasi ini belum diizinkan oleh server.', 404: 'Tempat ini tidak ditemukan. Kembali ke daftar untuk memilih tempat lain.', 429: 'Terlalu banyak permintaan. Tunggu sebentar sebelum mencoba lagi.' })[status] || 'Server belum bisa memuat data. Coba lagi sebentar.';
}
export async function request(baseUrl, path, { signal, fetcher = fetch, timeout = 10000 } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeout);
  try {
    const res = await fetcher(`${baseUrl}${path}`, { signal: controller.signal });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(errorMessage(res.status), { status: res.status, requestId: body.error?.request_id, retryAt: res.status === 429 ? retryAt(res.headers.get('Retry-After')) : 0 });
    if (!Object.hasOwn(body, 'data')) throw new ApiError('Format data belum cocok. Hubungi pengelola aplikasi.');
    return body;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError(timedOut ? 'Waktu tunggu habis. Periksa koneksi lalu coba lagi.' : 'Tidak tersambung ke server. Periksa koneksi lalu coba lagi.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
export const listPath = (q = '', page = 1) => `/api/restaurants?q=${encodeURIComponent(q.trim())}&page=${page}&limit=20`;
export const detailPath = id => `/api/restaurants/${encodeURIComponent(String(id))}`;
