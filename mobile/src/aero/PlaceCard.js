import { useState } from 'react';
import { View, StyleSheet, Image, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { Press, Glass, Txt, Orb, Tag } from './UI';
import { c } from './theme';
import { placeName, priceRange, distance } from './format';

export function PlaceArt({ item, large = false, wide = false }) {
  const [failed, setFailed] = useState(false);
  const green = Number(item.id) % 2 === 0;
  return <LinearGradient colors={green ? ['#F1FADC', '#D5EE9C', '#C2E57F'] : ['#E1F8FF', '#BAE7F3', '#9FD8EC']} style={[s.art, wide && { width: '100%', minHeight: 110, paddingVertical: 14 }, large && { width: '100%', minHeight: 210, borderRadius: 26 }]}>
    {item.photo_url && !failed ? <Image source={{ uri: item.photo_url }} onError={() => setFailed(true)} accessibilityLabel={`Foto ${placeName(item.name)}`} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <><View style={s.artRing}/><Orb name={green ? 'silverware-fork-knife' : 'bowl-mix-outline'} size={large ? 108 : 55} green={green} /><Txt style={{ color: green ? c.green : c.deep, fontSize: 10, marginTop: 12 }}>Ilustrasi</Txt></>}
  </LinearGradient>;
}
export default function PlaceCard({ item, onPress }) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 350 || fontScale > 1.3;
  return <Press label={`Lihat ${placeName(item.name)}`} onPress={onPress} style={{ marginBottom: 14 }}>
    <Glass style={[s.card, stacked && { flexDirection: 'column' }]}><PlaceArt item={item} wide={stacked} /><View style={s.body}>
      <View style={s.tags}>{item.is_demo && <Tag>Simulasi</Tag>}{item.is_verified && <Tag green>Terverifikasi</Tag>}</View>
      <Txt bold style={s.name}>{placeName(item.name)}</Txt>
      <Txt style={s.city}>{item.city || 'Lokasi belum tersedia'}</Txt>
      <Txt bold style={s.price}>{priceRange(item.price_range)}</Txt>
      {Number.isFinite(item.distance_km) && <Txt style={s.city}>{distance(item.distance_km)}</Txt>}
      <View style={s.bottom}><Txt style={{ fontSize: 11, color: c.deep }}>Lihat tempat</Txt><Icon name="arrow-top-right" size={18} color={c.deep}/></View>
    </View></Glass>
  </Press>;
}
const s = StyleSheet.create({ card: { flexDirection: 'row', overflow: 'hidden', minHeight: 174 }, art: { width: 96, flexShrink: 0, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, artRing: { position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', top: -20, left: -70 }, body: { flex: 1, minWidth: 0, padding: 15, gap: 5 }, tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 }, name: { fontSize: 17, lineHeight: 24, letterSpacing: -0.4 }, city: { fontSize: 11, lineHeight: 17, color: c.muted }, price: { fontSize: 12, lineHeight: 19, marginTop: 3 }, bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 } });
