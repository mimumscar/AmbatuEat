import { useMemo, useState, useEffect } from 'react';
import { Platform, StatusBar, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { FontContext, Txt, Press } from './UI';
import { Store } from './store';
import Explore from './Explore';
import Detail from './Detail';
import Journey, { Trip } from './Journey';
import Saved from './Saved';
import Profile from './Profile';
import { c } from './theme';
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const tabs = { Explore: ['Jelajah', 'compass-outline'], Journey: ['Perjalanan', 'map-marker-path'], Saved: ['Simpanan', 'bookmark-outline'], Profile: ['Ruang saya', 'account-outline'] };
const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: c.deep, background: c.ice, card: c.white, text: c.ink, border: c.line } };
function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  return <View style={{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: '#F7FCFE', borderTopWidth: 1, borderColor: '#FFFFFF', paddingTop: 6, paddingBottom: Math.max(8, insets.bottom), paddingLeft: insets.left, paddingRight: insets.right }}>{state.routes.map((route, index) => {
    const focused = state.index === index;
    const color = focused ? c.deep : c.muted;
    return <Press key={route.key} role="tab" label={tabs[route.name][0]} selected={focused} style={{ flex: 1, minWidth: 0 }} contentStyle={{ alignItems: 'center', paddingHorizontal: 3, gap: 3 }} onPress={() => { const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!focused && !event.defaultPrevented) navigation.navigate(route.name); }}>
      <View style={{ backgroundColor: focused ? '#D5EDF6' : 'transparent', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 18 }}><Icon allowFontScaling={false} name={focused && route.name === 'Explore' ? 'compass' : tabs[route.name][1]} size={23} color={color} /></View><Txt style={{ fontSize: 10, lineHeight: 16, color, textAlign: 'center' }}>{tabs[route.name][0]}</Txt>
    </Press>;
  })}</View>;
}
function Main() {
  return <Tab.Navigator tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'none' }}><Tab.Screen name="Explore" component={Explore}/><Tab.Screen name="Journey" component={Journey}/><Tab.Screen name="Saved" component={Saved}/><Tab.Screen name="Profile" component={Profile}/></Tab.Navigator>;
}
function initialParam(name, fallback) { return __DEV__ && Platform.OS === 'web' ? new URLSearchParams(window.location.search).get(name) || fallback : fallback; }
export default function AeroApp({ fontsLoaded }) {
  const [mode, setMode] = useState(() => initialParam('data', 'Demo data'));
  const [scenario, setScenario] = useState(() => initialParam('state', 'Ready'));
  const [saved, setSaved] = useState([]);
  const [session, setSession] = useState(null);
  const reduced = useReducedMotion();
  useEffect(() => { if (__DEV__ && Platform.OS === 'web') { const url = new URL(window.location.href); url.searchParams.set('data', mode); url.searchParams.set('state', scenario); window.history.replaceState({}, '', url); } }, [mode, scenario]);
  const store = useMemo(() => ({ mode, setMode, scenario, setScenario, saved, setSaved, session, setSession }), [mode, scenario, saved, session]);
  return <FontContext.Provider value={fontsLoaded}><Store.Provider value={store}><StatusBar barStyle="dark-content" /><NavigationContainer theme={navTheme}><Stack.Navigator screenOptions={{ headerShown: false, animation: reduced ? 'fade' : 'default', contentStyle: { backgroundColor: c.ice } }}><Stack.Screen name="Main" component={Main}/><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="Trip" component={Trip}/></Stack.Navigator></NavigationContainer></Store.Provider></FontContext.Provider>;
}
