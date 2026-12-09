import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { State, Action, Txt } from './UI';
import { c } from './theme';
export default function ErrorState({ error, retry }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!error.retryAt) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [error.retryAt]);
  const seconds = Math.max(0, Math.ceil(((error.retryAt || 0) - now) / 1000));
  return <View style={{ gap: 10, marginBottom: 16 }}><State kind="error" title={error.status === 404 ? 'Tempat tidak ditemukan' : 'Data belum dapat dimuat'} message={error.message} /><Action title={seconds ? `Coba lagi dalam ${seconds} detik` : 'Coba lagi'} disabled={seconds > 0} onPress={retry} secondary icon="refresh" />{error.requestId && <Txt selectable style={{ fontSize: 11, color: c.muted }}>Kode bantuan: {error.requestId}</Txt>}</View>;
}
