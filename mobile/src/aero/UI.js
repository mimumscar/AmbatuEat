import { createContext, useContext, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { c, shadow, motion } from './theme';

export const FontContext = createContext(true);
export function Txt({ children, style, bold, ...props }) {
  const fonts = useContext(FontContext);
  return <Text {...props} style={[s.text, { fontFamily: fonts ? (bold ? 'PlusJakartaSans_700Bold' : 'PlusJakartaSans_400Regular') : undefined, fontWeight: fonts ? undefined : bold ? '700' : '400' }, style]}>{children}</Text>;
}
export function Press({ children, onPress, label, disabled, selected, style, contentStyle, role = 'button', ...props }) {
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  return <Pressable {...props} accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} pressRetentionOffset={12} style={[{ minHeight: 48, opacity: disabled ? 0.5 : 1 }, style, focused && Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 2, outlineColor: c.blue, outlineOffset: 3 }]}>
    <Animated.View style={[contentStyle, { transform: [{ scale: pressed && !reduced ? 0.97 : 1 }], opacity: pressed ? 0.85 : 1, transitionProperty: ['transform', 'opacity'], transitionDuration: motion.press, transitionTimingFunction: motion.ease }]}>{children}</Animated.View>
  </Pressable>;
}
export function Glass({ children, style, ...props }) { return <View {...props} style={[s.glass, style]}>{children}</View>; }
export function Orb({ name = 'silverware-fork-knife', size = 52, green = false }) {
  return <LinearGradient accessible={false} colors={green ? ['#ECFFD2', '#B8E770', '#72B93D'] : ['#D5FAFF', '#6ACBEA', '#2496C2']} style={[s.orb, { width: size, height: size, borderRadius: size / 2 }]}>
    <View style={[s.shine, { height: size * 0.42, borderRadius: size / 2 }]} />
    <Icon name={name} size={size * 0.45} color={green ? c.green : c.ink} />
  </LinearGradient>;
}
export function Action({ title, onPress, secondary, icon = 'arrow-right', disabled }) {
  return <Press label={title} onPress={onPress} disabled={disabled} contentStyle={{ borderRadius: 18, overflow: 'hidden' }}>
    <LinearGradient colors={secondary ? ['#FFFFFF', '#EAF5F8'] : ['#0074A4', '#005787']} style={[s.action, secondary && { borderColor: '#7497A8' }]}>
      <Txt bold style={{ color: secondary ? c.deep : c.white, flex: 1 }}>{title}</Txt><Icon name={icon} size={21} color={secondary ? c.deep : c.white} />
    </LinearGradient>
  </Press>;
}
export function Tag({ children, green }) { return <View style={[s.tag, green && { backgroundColor: '#E8F6D5' }]}><Txt bold style={{ fontSize: 11, lineHeight: 16, color: green ? c.green : c.deep }}>{children}</Txt></View>; }
export function Heading({ title, subtitle, right }) { return <View style={s.heading}><View style={{ flex: 1, minWidth: 0 }}><Txt bold style={s.title}>{title}</Txt>{subtitle && <Txt style={s.sub}>{subtitle}</Txt>}</View>{right}</View>; }
export function Pill({ title, selected, onPress }) { return <Press label={title} selected={selected} onPress={onPress} contentStyle={[s.pill, selected && { backgroundColor: c.deep }]}><Txt bold style={{ fontSize: 12, color: selected ? c.white : c.deep }}>{selected ? '✓ ' : ''}{title}</Txt></Press>; }
export function State({ kind = 'empty', title, message, retry, retryLabel = 'Coba lagi' }) {
  return <Glass accessibilityLiveRegion="polite" style={s.state}>
    {kind === 'loading' ? <ActivityIndicator size="large" color={c.blue} /> : <Orb name={kind === 'error' ? 'cloud-alert-outline' : 'compass-outline'} size={64} />}
    <Txt bold style={{ fontSize: 19, textAlign: 'center' }}>{title || (kind === 'loading' ? 'Menyiapkan tempat makan' : 'Belum ada tempat di sini')}</Txt>
    <Txt style={{ color: c.muted, textAlign: 'center' }}>{message || (kind === 'loading' ? 'Sebentar, daftar sedang dimuat.' : 'Daftar akan muncul saat datanya tersedia.')}</Txt>
    {retry && <Action title={retryLabel} onPress={retry} secondary icon="refresh" />}
  </Glass>;
}
const s = StyleSheet.create({
  text: { color: c.ink, fontSize: 14, lineHeight: 22, flexShrink: 1, ...(Platform.OS === 'web' ? { overflowWrap: 'anywhere' } : {}) },
  glass: { backgroundColor: c.glass, borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 24, ...shadow },
  orb: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF', flexShrink: 0, overflow: 'hidden', ...shadow },
  shine: { position: 'absolute', left: 5, right: 5, top: 3, backgroundColor: 'rgba(255,255,255,0.52)' },
  action: { minHeight: 54, paddingHorizontal: 18, paddingVertical: 13, flexDirection: 'row', gap: 10, alignItems: 'center', borderRadius: 18, borderWidth: 1, borderColor: '#268BB4' },
  tag: { backgroundColor: '#E5F3F8', alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, maxWidth: '100%' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 14 },
  title: { fontSize: 23, lineHeight: 31, letterSpacing: -0.8 }, sub: { color: c.muted, fontSize: 12, lineHeight: 19, marginTop: 3 },
  pill: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: 24, backgroundColor: '#FFFFFF', minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: '#7497A8' },
  state: { padding: 24, gap: 14, alignItems: 'stretch', marginBottom: 16 },
});

