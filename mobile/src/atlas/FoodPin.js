import React from "react";
import { Text, View } from "react-native";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import Svg, { Path } from "react-native-svg";
import { c } from "./ui";

function foodMarker(place) {
  const name = place.name || "";
  if (/\b(sop|sup|soto|rawon|bakso|tekwan|coto|kuah)\b/i.test(name)) {
    return { icon: "bowl-outline", color: "#17695D" };
  }
  if (/\b(sate|satay)\b/i.test(name)) {
    return { icon: "skewer", color: "#942E2A" };
  }
  if (/\b(kopi|teh|jus|minuman|wedang|dawet|cendol)\b/i.test(name)) {
    return { icon: "cup-water", color: "#345777" };
  }
  return { icon: "food-outline", color: c.violet };
}

export function groupPlaces(points) {
  const cities = new Map();
  for (const p of points) {
    if (!p.location) continue;
    const key = p.city || "Daerah lain";
    const existing = cities.get(key);
    if (existing) existing.count++;
    else cities.set(key, { ...p, count: 1 });
  }
  return [...cities.values()];
}

export default function FoodPin({ place, selected, order, count }) {
  const icon = foodMarker(place);
  const route = order != null;
  const wide = count != null;
  return (
    <View
      style={{
        minWidth: 34,
        height: 34,
        paddingHorizontal: 5,
        flexDirection: "row",
        gap: 3,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: route || wide ? c.violet : icon.color,
        borderColor: c.paper,
        borderWidth: selected ? 3 : 1.5,
        borderRadius: 17,
      }}
    >
      {route ? (
        <Text style={{ color: "white", fontWeight: "700" }}>{order}</Text>
      ) : !wide && icon.icon === "skewer" ? (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            d="M3 21L21 3"
            stroke="white"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path
            d="M5 14l3-3 4 4-3 3z M10 9l3-3 4 4-3 3z M15 4l2-2 4 4-2 2z"
            fill="white"
          />
        </Svg>
      ) : (
        <Icon
          name={wide ? "food-outline" : icon.icon}
          size={17}
          color="white"
        />
      )}
      {wide && (
        <Text style={{ color: "white", fontSize: 11, fontWeight: "700" }}>
          {count}
        </Text>
      )}
    </View>
  );
}
