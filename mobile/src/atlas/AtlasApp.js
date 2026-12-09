import React from "react";
import { StatusBar, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useReducedMotion } from "react-native-reanimated";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { Auth, Consent, Credits, Profile, Welcome } from "./Access";
import { Calories, Catalog, Dish, Explore, Place, Region } from "./Discover";
import { DetailTrail, Editor, Note, Session, Trails } from "./Trips";
import { AtlasStore } from "./store";
import Manage from "./Manage";
import { c } from "./ui";
const Stack = createNativeStackNavigator(),
  Tabs = createBottomTabNavigator();
const screens = {
  Jelajah: [Explore, "map-outline"],
  Katalog: [Catalog, "silverware-fork-knife"],
  Profil: [Profile, "account-circle-outline"],
};
function Main() {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarAccessibilityLabel: route.name,
        tabBarActiveTintColor: c.mint,
        tabBarInactiveTintColor: "#EEE7F9",
        tabBarStyle: {
          backgroundColor: c.violet,
          borderTopColor: "#A58BD8",
          height: 67 + insets.bottom + Math.ceil(Math.max(0, fontScale - 1) * 20),
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 16, fontWeight: "600" },
        tabBarIcon: ({ color, focused }) => (
          <View
            style={{
              width: 43,
              height: 28,
              borderRadius: 14,
              backgroundColor: focused ? c.mint : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon
              name={screens[route.name][1]}
              color={focused ? c.violet : color}
              size={20}
              accessible={false}
              importantForAccessibility="no"
            />
          </View>
        ),
      })}
    >
      {Object.entries(screens).map(([name, [screen]]) => (
        <Tabs.Screen key={name} name={name} component={screen} />
      ))}
    </Tabs.Navigator>
  );
}
const routes = {
  Welcome,
  Login: Auth,
  Daftar: Auth,
  Izin: Consent,
  Main,
  Jalur: Trails,
  Kelola: Manage,
  Daerah: Region,
  Tempat: Place,
  Hidangan: Dish,
  Kalori: Calories,
  DetailJalur: DetailTrail,
  Editor,
  Sesi: Session,
  Catatan: Note,
  Kredit: Credits,
};
export default function AtlasApp() {
  const reduce = useReducedMotion();
  return (
    <AtlasStore>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer
        theme={{
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: c.paper,
            card: c.paper,
            text: c.ink,
            primary: c.brick,
          },
        }}
      >
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: reduce ? "none" : "default",
            contentStyle: { backgroundColor: c.paper },
          }}
        >
          {Object.entries(routes).map(([name, screen]) => (
            <Stack.Screen key={name} name={name} component={screen} />
          ))}
        </Stack.Navigator>
      </NavigationContainer>
    </AtlasStore>
  );
}
