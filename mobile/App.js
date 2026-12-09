import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AtlasApp from './src/atlas/AtlasApp';
SplashScreen.preventAutoHideAsync().catch(() => {});
export default function App() {
  const [loaded, error] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_700Bold, ...MaterialCommunityIcons.font });
  useEffect(() => { if (loaded || error) SplashScreen.hideAsync().catch(() => {}); }, [loaded, error]);
  if (!loaded && !error) return null;
  return <SafeAreaProvider><AtlasApp /></SafeAreaProvider>;
}
