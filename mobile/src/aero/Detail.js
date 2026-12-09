import { ScrollView, View, Linking } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Page, Top, layout } from './Layout';
import { Txt, Glass, Heading, Tag, State, Action } from './UI';
import { PlaceArt } from './PlaceCard';
import ErrorState from './ErrorState';
import useCatalog from './useCatalog';
import { useStore } from './store';
import { money, placeName, priceRange, distance } from './format';
import { c } from './theme';

export default function Detail({ navigation, route }) {
  const { data: item, loading, error, retry } = useCatalog({ id: route.params.id });
  const { saved, setSaved } = useStore();
  const isSaved = saved.some(p => p.id === item?.id);
  const save = () => { setSaved(prev => isSaved ? prev.filter(p => p.id !== item.id) : [...prev, item]); Haptics.selectionAsync().catch(() => {}); };
  return <Page><Top title="Tempat makan" back={() => navigation.goBack()} demo={item?.is_demo} /><ScrollView contentContainerStyle={layout.content}>
    {loading ? <State kind="loading" /> : error ? <ErrorState error={error} retry={retry} /> : item && <>
      <PlaceArt item={item} large />
      <View style={{ gap: 9 }}>{item.is_verified && <Tag green>Terverifikasi</Tag>}<Txt bold style={{ fontSize: 29, lineHeight: 38, letterSpacing: -1 }}>{placeName(item.name)}</Txt><Txt style={{ color: c.muted }}>{item.address || 'Alamat belum tersedia'}</Txt></View>
      <Action title={isSaved ? 'Hapus dari simpanan' : 'Simpan tempat ini'} onPress={save} icon={isSaved ? 'bookmark-check' : 'bookmark-outline'} secondary={isSaved} />
      <Txt accessibilityLiveRegion="polite" style={layout.caption}>{isSaved ? 'Tempat tersimpan selama aplikasi ini terbuka.' : 'Simpan untuk menemukannya lagi nanti.'}</Txt>
      <Glass style={layout.panel}><Txt bold>{priceRange(item.price_range)}</Txt><Txt>{item.opening_hours || 'Jadwal belum tersedia'}</Txt><Txt style={layout.caption}>{distance(item.distance_km)}</Txt></Glass>
      <Heading title="Dari dapur" subtitle="Menu dan porsi yang tercatat di tempat ini" />
      {item.menus?.length ? item.menus.map(menu => <Glass key={menu.id} style={layout.panel}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{menu.is_demo && <Tag>Menu simulasi</Tag>}{!menu.is_available && <Tag>Belum tersedia</Tag>}</View>
        <Txt bold style={{ fontSize: 21, lineHeight: 29 }}>{menu.name}</Txt><Txt bold style={{ color: c.deep }}>{money(menu.price?.amount)}</Txt><Txt>{menu.portion || 'Informasi porsi belum tersedia'}</Txt>
        <View style={{ height: 1, backgroundColor: c.line, marginVertical: 4 }} /><Txt bold>Cerita hidangan</Txt><Txt>{menu.food?.cultural_story || 'Cerita budaya belum tersedia.'}</Txt>
        {menu.food?.story_source && <Txt selectable style={layout.caption}>Sumber: {menu.food.story_source}</Txt>}
        {typeof menu.food?.story_source === 'string' && /^https?:\/\//i.test(menu.food.story_source) && <Action title="Buka sumber cerita" secondary onPress={() => Linking.openURL(menu.food.story_source).catch(() => {})} icon="open-in-new" />}
        <View style={{ padding: 14, borderRadius: 16, backgroundColor: '#EDF5E3', gap: 4 }}><Txt bold style={{ color: c.green }}>Tentang gizi</Txt><Txt style={{ color: c.green }}>{menu.nutrition === null || menu.nutrition === undefined ? 'Data gizi belum tersedia' : 'Data gizi memerlukan format yang disepakati dengan mitra.'}</Txt></View>
      </Glass>) : <State title="Menu belum dicantumkan" message="Informasi tempat tetap bisa dilihat. Menu akan muncul setelah datanya tersedia." />}
    </>}
  </ScrollView></Page>;
}
