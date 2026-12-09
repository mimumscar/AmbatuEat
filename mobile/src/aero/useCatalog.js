import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL, USE_API } from './config';
import { request, listPath, detailPath, ApiError, errorMessage } from './api';
import { dataset, mockDetail } from './fixtures';
import { useStore } from './store';

// Both preview and API meet at this boundary, so cards never depend on fixtures.
export default function useCatalog({ query = '', id } = {}) {
  const { mode, scenario, setScenario } = useStore();
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ loading: true, data: id === undefined ? [] : null, error: null, more: false });
  const activeKey = useRef('');
  const key = `${query}|${mode}|${scenario}|${id}|${version}`;
  const actualPage = activeKey.current === key ? page : 1;
  useEffect(() => {
    if (activeKey.current !== key) { activeKey.current = key; setPage(1); }
    const controller = new AbortController();
    const append = actualPage > 1;
    setResult(prev => ({ ...prev, loading: true, error: null, ...(append ? {} : { data: id === undefined ? [] : null, more: false }) }));
    const timer = setTimeout(async () => {
      if (__DEV__ && !USE_API && scenario === 'Loading') return;
      try {
        let body;
        if (__DEV__ && !USE_API && scenario !== 'Ready') {
          const status = Number(scenario) || 0;
          throw new ApiError(status ? errorMessage(status) : scenario === 'Timeout' ? 'Waktu tunggu habis. Periksa koneksi lalu coba lagi.' : 'Tidak tersambung ke server. Periksa koneksi lalu coba lagi.', { status, requestId: 'demo-request', retryAt: status === 429 ? Date.now() + 3000 : 0 });
        }
        if (USE_API) body = await request(API_BASE_URL, id === undefined ? listPath(query, actualPage) : detailPath(id), { signal: controller.signal });
        else if (id !== undefined) {
          const item = mockDetail(id, mode);
          if (!item) throw new ApiError(errorMessage(404), { status: 404 });
          body = { data: item };
        } else {
          const filtered = dataset(mode).filter(r => `${r.name || ''} ${r.address || ''}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id')));
          body = { data: filtered.slice(0, actualPage * 20), meta: { total: filtered.length, page: actualPage, total_pages: Math.ceil(filtered.length / 20) } };
        }
        if (controller.signal.aborted) return;
        if (id === undefined && !Array.isArray(body.data)) throw new ApiError('Format daftar belum cocok. Hubungi pengelola aplikasi.');
        setResult(prev => ({ loading: false, error: null, data: append && USE_API ? [...prev.data, ...body.data.filter(r => !prev.data.some(p => p.id === r.id))] : body.data, more: body.meta?.page < body.meta?.total_pages, total: body.meta?.total ?? 0 }));
      } catch (error) { if (!controller.signal.aborted) setResult(prev => ({ ...prev, loading: false, error })); }
    }, USE_API && id !== undefined ? 0 : 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, actualPage, query, id, mode, scenario]);
  return { ...result, retry: () => { setScenario('Ready'); setVersion(v => v + 1); }, loadMore: () => { if (!result.loading && !result.error && result.more) setPage(p => p + 1); } };
}
