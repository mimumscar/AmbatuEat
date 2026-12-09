import React, { useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { c, bold, T } from "./ui";

export default function ExploreSheet({
  map,
  count,
  resetKey,
  ...listProps
}) {
  const [panel, setPanel] = useState({ key: resetKey, open: false });
  const open = panel.key === resetKey ? panel.open : true;
  const [height, setHeight] = useState(0);
  const dragStart = useRef(null);

  function setOpen(value) {
    setPanel({ key: resetKey, open: value });
  }

  return (
    <View
      style={{ flex: 1 }}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {map(open ? Math.round(height * 0.62) : 68)}
      <View
        testID="explore-sheet-header"
        style={{
          position: "absolute",
          left: open ? 0 : 12,
          right: open ? 0 : 12,
          bottom: open ? 0 : 8,
          height: open ? "62%" : undefined,
          backgroundColor: c.white,
          borderRadius: 16,
          borderBottomLeftRadius: open ? 0 : 16,
          borderBottomRightRadius: open ? 0 : 16,
          elevation: 4,
          shadowColor: c.ink,
          shadowOpacity: 0.14,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
        }}
      >
        <View
          onStartShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            dragStart.current = event.nativeEvent.pageY;
          }}
          onResponderRelease={(event) => {
            const delta = event.nativeEvent.pageY - dragStart.current;
            dragStart.current = null;
            if (Math.abs(delta) >= 12) setOpen(delta < 0);
          }}
          onResponderTerminate={() => { dragStart.current = null; }}
          style={{ height: 14, justifyContent: "center", alignItems: "center", touchAction: "none" }}
        >
          <View style={{ width: 30, height: 3, borderRadius: 2, backgroundColor: c.line }} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            (open ? "Ciutkan daftar tempat" : "Buka daftar tempat") +
            (count == null ? "" : ", " + count + " tempat makan")
          }
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => ({
            minHeight: 44,
            paddingHorizontal: 16,
            paddingBottom: 6,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            backgroundColor: pressed ? c.mint : "transparent",
          })}
        >
          <T style={{ flex: 1, fontFamily: bold, fontSize: 14 }}>
            {count == null ? "Tempat makan" : count + " tempat makan"}
          </T>
          <Icon name={open ? "chevron-down" : "chevron-up"} color={c.teal} size={22} />
        </Pressable>
        {open && (
          <FlatList
            {...listProps}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
          />
        )}
      </View>
    </View>
  );
}
