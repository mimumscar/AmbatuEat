import { cubicBezier } from 'react-native-reanimated';
// Dark text stays on pale glass. Saturated blue identifies actions.
export const c = { ink: '#113C50', muted: '#456777', blue: '#006A9C', deep: '#07517B', sky: '#72D8F1', ice: '#EAF7FB', white: '#FFFFFF', green: '#286328', lime: '#BFEA6D', line: '#A9CFDC', glass: 'rgba(255,255,255,0.91)', error: '#A72C35' };
export const shadow = { shadowColor: '#145E77', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.09, shadowRadius: 14, elevation: 3 };
// Native Reanimated requires an easing object, not a CSS function string.
export const motion = { press: 120, ease: cubicBezier(0.23, 1, 0.32, 1) };
