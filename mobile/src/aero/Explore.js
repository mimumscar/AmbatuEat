import { useState } from 'react';
import { View, FlatList, TextInput, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import Animated, { FadeIn, FadeInDown, Easing, useReducedMotion } from 'react-native-reanimated';
import { Txt, Press, Glass, Orb, Tag, Heading, State, Action } from './UI';
import { Page } from './Layout';
import Landscape from './Landscape';
import PlaceCard from './PlaceCard';
import ErrorState from './ErrorState';
import useCatalog from './useCatalog';
import { c } from './theme';
import { USE_API } from './config';

export default function Explore({ navigation }) {
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState(false);
  const reduced = useReducedMotion();
  const catalog = useCatalog({ query });
  return <Page><FlatList data={catalog.data} keyExtractor={item => String(item.id)} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" initialNumToRender={5} windowSize={5}
    ListHeaderComponent={<>
      <View style={s.brand}><View style={s.brandName}><Orb size={39} name="silverware-fork-knife" /><View><Txt bold style={s.wordmark}>AmbatuEat</Txt><Txt style={s.eyebrow}>Jelajah rasa, pelan-pelan.</Txt></View></View><Press label="Buka ruang saya" onPress={() => navigation.navigate('Profile')} contentStyle={s.profile}><Icon name="account-outline" size={23} color={c.deep} /></Press></View>
      <Animated.View entering={reduced ? FadeIn.duration(150) : FadeInDown.duration(250).easing(Easing.bezier(0.23, 1, 0.32, 1))} style={s.hero}>
        <View style={StyleSheet.absoluteFill}><Landscape /></View>
        <View style={s.heroContent}><View style={s.location}><Icon name="map-marker-outline" size={15} color={c.deep} /><Txt bold style={{ fontSize: 11, color: c.deep }}>Yogyakarta</Txt></View><Txt bold style={s.heroTitle}>Rasa lokal.{ '\n' }Udara baru.</Txt><Txt style={s.heroCopy}>Cari tempat makan untuk{ '\n' }persinggahan berikutnya.</Txt><Press label="Lihat jalur kuliner" onPress={() => navigation.navigate('Journey')} contentStyle={s.heroLink}><Txt bold style={{ fontSize: 12, color: c.deep }}>Lihat jalur kuliner</Txt><Icon name="arrow-right" size={18} color={c.deep} /></Press></View>
      </Animated.View>
      <View style={s.section}><Txt bold style={s.searchLabel}>Mau singgah di mana?</Txt><Glass style={[s.search, focus && { borderColor: c.blue, borderWidth: 2 }]}><Icon name="magnify" size={23} color={c.blue} /><TextInput accessibilityLabel="Cari nama atau alamat tempat" placeholder="Cari nama atau alamat" placeholderTextColor={c.muted} value={query} onChangeText={setQuery} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} maxLength={100} returnKeyType="search" style={s.input} />{query.length > 0 && <Press label="Hapus pencarian" onPress={() => setQuery('')} contentStyle={s.clear}><Icon name="close" size={19} color={c.deep}/></Press>}</Glass></View>
      <Heading title={query ? 'Hasil pencarian' : 'Tempat untuk disinggahi'} subtitle={query ? 'Berdasarkan nama dan alamat tempat' : 'Kenali menunya, temukan cerita di baliknya.'} right={!USE_API ? <Tag>Data simulasi</Tag> : null} />
    </>}
    renderItem={({ item }) => <PlaceCard item={item} onPress={() => navigation.navigate('Detail', { id: item.id })} />}
    ListEmptyComponent={!catalog.loading && !catalog.error ? <State title={query ? 'Belum ada yang cocok' : 'Belum ada tempat makan'} message={query ? 'Coba nama lain atau hapus pencarian untuk melihat semua tempat.' : 'Daftar tempat makan belum tersedia. Kamu bisa memuatnya lagi.'} retry={query ? () => setQuery('') : catalog.retry} retryLabel={query ? 'Hapus pencarian' : 'Muat ulang'} /> : null}
    ListFooterComponent={<View style={{ gap: 12 }}>{catalog.loading && <State kind="loading" />}{catalog.error && <ErrorState error={catalog.error} retry={catalog.retry} />}{!catalog.loading && !catalog.error && catalog.more && <Action title="Muat tempat lainnya" onPress={catalog.loadMore} secondary />}{catalog.data.length > 0 && <Txt style={s.footnote}>{catalog.data.length} dari {catalog.total} tempat · Informasi harga mengikuti data tempat.</Txt>}</View>}
  /></Page>;
}
const s = StyleSheet.create({ content: { paddingHorizontal: 20, paddingBottom: 28 }, brand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20, gap: 10 }, brandName: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }, wordmark: { fontSize: 21, letterSpacing: -0.8, lineHeight: 28 }, eyebrow: { fontSize: 10, lineHeight: 16, color: c.muted }, profile: { width: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.7)', borderRadius: 24, borderWidth: 1, borderColor: '#FFFFFF' }, hero: { borderRadius: 28, borderWidth: 1, borderColor: '#FFFFFF', overflow: 'hidden', minHeight: 315 }, heroContent: { padding: 24, paddingBottom: 70, alignItems: 'flex-start' }, location: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#F0FBFD', borderRadius: 20 }, heroTitle: { fontSize: 38, lineHeight: 43, letterSpacing: -1.8, marginTop: 16 }, heroCopy: { marginTop: 9, fontSize: 12, lineHeight: 19, color: c.ink }, heroLink: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 15, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 23, marginTop: 16, minHeight: 48 }, section: { marginTop: 24 }, searchLabel: { fontSize: 14, marginBottom: 10 }, search: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 16, paddingRight: 8, borderRadius: 18, borderColor: '#7497A8', gap: 8, shadowOpacity: 0.03 }, input: { flex: 1, minWidth: 0, fontSize: 13, color: c.ink, paddingVertical: 16, minHeight: 54 }, clear: { width: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center' }, footnote: { fontSize: 11, lineHeight: 18, textAlign: 'center', color: c.muted, marginTop: 4 } });


