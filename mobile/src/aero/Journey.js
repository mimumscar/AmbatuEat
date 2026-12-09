import { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, Easing, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Page, Top, Sheet, layout } from './Layout';
import { Txt, Glass, Orb, Tag, Action, Heading } from './UI';
import Landscape from './Landscape';
import { route as trail } from './fixtures';
import { useStore } from './store';
import { placeName } from './format';
import { c } from './theme';

export default function Journey({ navigation }) {
  const { session } = useStore();
  return <Page><Top title="Perjalanan" demo /><ScrollView contentContainerStyle={layout.content}>
    <Heading title="Satu jalur, beberapa rasa." subtitle="Coba urutan persinggahan dalam perjalanan kuliner." />
    <Glass style={{ overflow: 'hidden' }}><View style={{ height: 220 }}><Landscape /><View style={s.routeBadge}><Tag green>Jalur simulasi · Versi {trail.version}</Tag></View></View><View style={layout.panel}><Txt bold style={{ fontSize: 27, lineHeight: 35, letterSpacing: -0.8 }}>{trail.name}</Txt><Txt style={{ color: c.muted }}>{trail.stops.length} persinggahan kuliner</Txt><View style={s.orbs}>{trail.stops.map((item, i) => <View key={item.id} style={layout.row}><Orb name={i === 1 ? 'bowl-mix-outline' : 'silverware-fork-knife'} size={40} green={i % 2 === 0} />{i < trail.stops.length - 1 && <Txt style={{ color: c.muted }}>···</Txt>}</View>)}</View><Action title={session ? 'Lanjutkan sesi kunjungan' : 'Lihat urutan perjalanan'} onPress={() => navigation.navigate('Trip')} icon="map-marker-path" /></View></Glass>
    <Txt style={layout.caption}>Ini simulasi urutan kunjungan. Belum ada petunjuk arah, pengukuran langkah, atau estimasi kalori berjalan.</Txt>
  </ScrollView></Page>;
}
export function Trip({ navigation }) {
  const { session, setSession } = useStore();
  const [confirm, setConfirm] = useState(false);
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const stops = session?.stops || trail.stops;
  const checked = session?.checked || [];
  const complete = !!session && checked.length === stops.length;
  const checkIn = (id) => {
    setSession(prev => {
      if (!prev || prev.stops[prev.checked.length]?.id !== id) return prev;
      return { ...prev, checked: [...prev.checked, id] };
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };
  return <Page><Top title={session ? 'Sesi kunjungan' : 'Urutan perjalanan'} back={() => navigation.goBack()} demo /><ScrollView contentContainerStyle={layout.content}>
    <Txt bold style={{ fontSize: 30, lineHeight: 39, letterSpacing: -1 }}>{session?.name || trail.name}</Txt><Tag green>{session ? `Terkunci pada versi ${session.version}` : `Versi ${trail.version} · ${stops.length} titik`}</Tag>
    {session && <Glass style={layout.panel}><Txt bold accessibilityLiveRegion="polite">{checked.length} dari {stops.length} titik dikunjungi</Txt><View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: stops.length, now: checked.length }} style={s.track}><View style={[s.progress, { width: `${checked.length / Math.max(1, stops.length) * 100}%` }]} /></View></Glass>}
    {complete && <Animated.View entering={reduced ? FadeIn.duration(120) : FadeInDown.duration(240).easing(Easing.bezier(0.23, 1, 0.32, 1))}><Glass style={[layout.panel, { backgroundColor: '#EFF9DF' }]}><Orb green name="check-all" size={68} /><Txt bold style={{ fontSize: 23, lineHeight: 31 }}>Semua persinggahan tercatat.</Txt><Txt>Kamu sudah menandai {stops.length} titik dalam sesi simulasi ini.</Txt></Glass></Animated.View>}
    <View>{stops.map((item, i) => { const done = checked.includes(item.id); const active = session && i === checked.length; return <View key={item.id} style={s.stop}><View style={s.rail}><Orb green={done} name={done ? 'check' : 'map-marker-outline'} size={44} />{i < stops.length - 1 && <View style={s.dots} />}</View><Glass style={[layout.panel, { flex: 1, minWidth: 0, marginBottom: 18 }]}><Txt style={layout.caption}>Persinggahan {i + 1}{done ? ' · Tercatat' : active ? ' · Berikutnya' : ''}</Txt><Txt bold style={{ fontSize: 18, lineHeight: 26 }}>{placeName(item.name)}</Txt><Txt style={layout.caption}>{item.address}</Txt>{active && <Action title="Saya sudah singgah" onPress={() => checkIn(item.id)} icon="check" />}{!session && <Txt style={layout.caption}>Dicatat berurutan setelah sesi dimulai.</Txt>}</Glass></View>; })}</View>
  </ScrollView><View style={[s.footer, { paddingBottom: Math.max(14, insets.bottom) }]}><Action title={session ? (complete ? 'Selesaikan sesi' : 'Akhiri sesi') : 'Mulai sesi kunjungan'} secondary={!!session} icon={session ? 'flag-checkered' : 'walk'} onPress={() => session ? setConfirm(true) : setSession({ name: trail.name, version: trail.version, stops: trail.stops.map(item => ({ ...item })), checked: [] })} /></View>
    <Sheet visible={confirm} title={complete ? 'Selesaikan perjalanan?' : 'Akhiri sesi ini?'} onClose={() => setConfirm(false)}><Txt>{checked.length} dari {stops.length} titik sudah tercatat. Catatan simulasi ini akan dihapus setelah sesi diakhiri.</Txt><Action title="Akhiri dan kembali" onPress={() => { setSession(null); setConfirm(false); navigation.goBack(); }} icon="check" /><Action title="Lanjutkan sesi" secondary onPress={() => setConfirm(false)} icon="arrow-left" /></Sheet>
  </Page>;
}
const s = StyleSheet.create({ routeBadge: { position: 'absolute', top: 18, left: 18 }, orbs: { flexDirection: 'row', gap: 12, marginVertical: 8, flexWrap: 'wrap' }, stop: { flexDirection: 'row', gap: 12 }, rail: { alignItems: 'center', width: 44 }, dots: { flex: 1, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: '#90B1BE', marginVertical: 6 }, track: { height: 8, backgroundColor: '#D5E6E9', borderRadius: 8, overflow: 'hidden' }, progress: { height: 8, borderRadius: 8, backgroundColor: c.green }, footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: c.glass, borderTopWidth: 1, borderColor: '#FFFFFF' } });
