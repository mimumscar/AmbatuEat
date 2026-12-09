import { FlatList } from 'react-native';
import { Page, Top, layout } from './Layout';
import { Heading, State } from './UI';
import PlaceCard from './PlaceCard';
import { useStore } from './store';
export default function Saved({ navigation }) {
  const { saved } = useStore();
  return <Page><Top title="Simpanan" /><FlatList data={saved} keyExtractor={item => String(item.id)} contentContainerStyle={layout.content} ListHeaderComponent={<Heading title="Ingat tempatnya." subtitle={`${saved.length} tempat tersimpan selama aplikasi terbuka`} />} renderItem={({ item }) => <PlaceCard item={item} onPress={() => navigation.navigate('Detail', { id: item.id })} />} ListEmptyComponent={<State title="Tempat pilihanmu, nanti di sini" message="Temukan tempat yang ingin kamu kunjungi, lalu simpan dari halaman detailnya." retry={() => navigation.navigate('Explore')} retryLabel="Jelajahi tempat makan" />} /></Page>;
}
