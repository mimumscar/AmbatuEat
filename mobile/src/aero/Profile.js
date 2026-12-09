import { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { Page, Top, Sheet, layout } from './Layout';
import { Txt, Glass, Orb, Tag, Action, Heading, Pill } from './UI';
import { useStore } from './store';
import { USE_API } from './config';
export default function Profile({ navigation }) {
  const [partner, setPartner] = useState(null);
  const { mode, setMode, scenario, setScenario } = useStore();
  const partners = [{ name: 'AmbatuMove', icon: 'walk', text: 'Perkiraan energi dari perjalanan berjalan kaki.' }, { name: 'Ambanourish', icon: 'leaf', text: 'Informasi gizi dan rencana makan.' }];
  return <Page><Top title="Ruang saya" /><ScrollView contentContainerStyle={layout.content}>
    <Glass style={[layout.panel, { paddingVertical: 28 }]}><Orb size={72} name="account-outline" /><Heading title="Jelajah sebagai tamu" subtitle="Katalog bisa dibaca tanpa membuat akun." /><Tag>Belum ada akun terhubung</Tag><Txt style={layout.caption}>Simpanan dan sesi kunjungan berada di memori aplikasi. Data akan hilang saat aplikasi dimuat ulang.</Txt></Glass>
    <Heading title="Ruang untuk terhubung" subtitle="Dua layanan untuk melengkapi perjalanan kuliner." />
    {partners.map((p, i) => <Glass key={p.name} style={layout.panel}><View style={layout.row}><Orb name={p.icon} green={i === 1} /><View style={{ flex: 1 }}><Txt bold style={{ fontSize: 19 }}>{p.name}</Txt><Txt style={layout.caption}>Belum terhubung</Txt></View></View><Txt>{p.text}</Txt><Action title={`Tentang ${p.name}`} secondary onPress={() => setPartner(p)} icon="information-outline" /></Glass>)}
    {__DEV__ && !USE_API && <Glass style={layout.panel}><Txt bold>Pengujian tampilan</Txt><Txt style={layout.caption}>Kontrol pengembang. Mengganti data contoh tanpa mengubah komponen.</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['Demo data', 'Worst case', 'Empty', 'One', '1,000 rows'].map(label => <Pill key={label} title={label} selected={mode === label} onPress={() => setMode(label)} />)}</View><Txt bold>Kondisi data</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['Ready', 'Loading', 'Offline', 'Timeout', '400', '401', '403', '404', '429'].map(label => <Pill key={label} title={label} selected={scenario === label} onPress={() => setScenario(label)} />)}</View><Action title="Lihat hasil pengujian" onPress={() => navigation.navigate('Explore')} /></Glass>}
  </ScrollView><Sheet visible={!!partner} title={partner?.name || ''} onClose={() => setPartner(null)}><Txt>{partner?.text}</Txt><Txt>Integrasi belum tersedia. Aplikasi belum meminta atau mengirim data akun ke layanan ini.</Txt></Sheet></Page>;
}
