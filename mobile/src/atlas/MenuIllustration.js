import React, { useState } from "react";
import { Image, View } from "react-native";

const sheet = require("../../assets/atlas/Menu-Illustrations.png");
const tileNames = [
  "es teh", "ikan kuah kuning", "kopi", "nasi bungkus", "nasi lauk",
  "nasi putih", "roti oles cokelat", "rujak cingur", "sate padang", "minuman",
];

export function hasMenuIllustration(name) {
  return tileNames.includes(name?.trim().toLowerCase());
}

export function MenuIllustration({ name, height = "100%", decorative = false }) {
  const index = tileNames.indexOf(name?.trim().toLowerCase());
  const [size, setSize] = useState({ width: 0, height: 0 });
  const tile = Math.max(size.width, size.height);
  return (
    <View
      onLayout={({ nativeEvent }) => {
        const { width, height } = nativeEvent.layout;
        setSize({ width, height });
      }}
      style={{ width: "100%", height, overflow: "hidden" }}
    >
      {tile > 0 && index >= 0 && (
        <Image
          accessible={!decorative}
          accessibilityLabel={decorative ? undefined : "Ilustrasi " + name}
          source={sheet}
          resizeMode="stretch"
          style={{
            position: "absolute",
            width: tile * 5,
            height: tile * 2,
            left: (size.width - tile) / 2 - (index % 5) * tile,
            top: (size.height - tile) / 2 - Math.floor(index / 5) * tile,
          }}
        />
      )}
    </View>
  );
}
