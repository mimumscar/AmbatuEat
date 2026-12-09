import { View, StyleSheet, ScrollView, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { Press, Txt, Tag, Action } from './UI';
import { c } from './theme';
export function Page({ children }) { return <LinearGradient colors={['#DBF3FC', '#F0F9F3', '#DCEEF4']} style={s.page}><SafeAreaView edges={['top', 'left', 'right']} style={s.page}>{children}</SafeAreaView></LinearGradient>; }
export function Top({ title, back, demo = false }) { return <View style={s.top}>{back && <Press label="Kembali" onPress={back} contentStyle={s.back}><Icon name="arrow-left" size={23} color={c.deep} /></Press>}<Txt bold style={{ fontSize: 18, flex: 1 }}>{title}</Txt>{demo && <Tag>Data simulasi</Tag>}</View>; }
export function Sheet({ visible, title, children, onClose }) { return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><View style={s.veil}><SafeAreaView edges={['bottom']} style={s.sheet} accessibilityViewIsModal><ScrollView contentContainerStyle={{ padding: 24, gap: 18 }}><Txt bold style={{ fontSize: 23, lineHeight: 30 }}>{title}</Txt>{children}<Action title="Tutup" onPress={onClose} secondary icon="close" /></ScrollView></SafeAreaView></View></Modal>; }
export const layout = StyleSheet.create({ content: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, panel: { padding: 20, gap: 12 }, caption: { color: c.muted, fontSize: 12, lineHeight: 19 } });
const s = StyleSheet.create({ page: { flex: 1 }, top: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }, back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white, borderRadius: 24, borderWidth: 1, borderColor: c.line }, veil: { flex: 1, backgroundColor: 'rgba(14,45,60,0.42)', justifyContent: 'flex-end' }, sheet: { backgroundColor: '#F3FAFC', borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '85%' } });
