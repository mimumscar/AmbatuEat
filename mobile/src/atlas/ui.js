import React from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { SvgXml } from "react-native-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import mapXml from "../../assets/atlas/map.json";
import { mediaUrl } from "./service";
import { hasMenuIllustration, MenuIllustration } from "./MenuIllustration";

export const c = {
  paper: "#FCFAF6",
  masthead: "#F0D7BE",
  ink: "#282039",
  muted: "#5A5062",
  brick: "#AC362A",
  green: "#15564E",
  line: "#B8A8BC",
  tan: "#F8E6D4",
  gold: "#D9A441",
  white: "#FFFFFF",
  violet: "#41246F",
  mint: "#C9F5D7",
  teal: "#12645A",
};
export const family = "PlusJakartaSans_400Regular",
  bold = "PlusJakartaSans_700Bold";
export const photos = {
  "Batagor": require("../../assets/atlas/Batagor.jpg"),
  "Siomay Bandung": require("../../assets/atlas/Siomay-Bandung.jpg"),
  "Mi Kocok": require("../../assets/atlas/Mi-Kocok.jpg"),
  "Seblak": require("../../assets/atlas/Seblak.jpg"),
  "Soto Banjar": require("../../assets/atlas/Soto-Banjar.jpg"),
  "Kerak Telor": require("../../assets/atlas/Kerak-Telor.jpg"),
  "Bir Pletok": require("../../assets/atlas/Bir-Pletok.jpg"),
  "Lumpia Rebung": require("../../assets/atlas/Lumpia-Rebung.jpg"),
  "Nasi Kapau": require("../../assets/atlas/Nasi-Kapau.jpg"),
  "Gulai Tempoyak": require("../../assets/atlas/Gulai-Tempoyak.jpg"),
  Gudeg: require("../../assets/atlas/Gudeg.jpg"),
  Sate: require("../../assets/atlas/Satay.jpg"),
  Bakmi: require("../../assets/atlas/Bakmi.jpg"),
  Pempek: require("../../assets/atlas/Pempek.jpg"),
  Rawon: require("../../assets/atlas/Rawon.jpg"),
  Tekwan: require("../../assets/atlas/Tekwan.jpg"),
  Rendang: require("../../assets/atlas/Rendang.jpg"),
  "Sate Lilit": require("../../assets/atlas/Sate-Lilit.jpg"),
  "Nasi Campur Bali": require("../../assets/atlas/Nasi-Campur-Bali.jpg"),
  "Coto Makassar": require("../../assets/atlas/Coto-Makassar.jpg"),
  "Pisang Epe": require("../../assets/atlas/Pisang-Epe.jpg"),
  Papeda: require("../../assets/atlas/Papeda.jpg"),
};
export const gudegCover = require("../../assets/atlas/Gudeg-Cover.png");
const wordmark = require("../../assets/atlas/Logo-AmbatuEat.png");
export function Brand({ width = 142 }) {
  return (
    <Image
      accessibilityLabel="AmbatuEat"
      source={wordmark}
      resizeMode="contain"
      style={{ width, height: width / 2.95, flexShrink: 0 }}
    />
  );
}
export const clean = (s) => (s || "")
  .replace(/\[demo\]/gi, "")
  .replace(/\bcontoh\b\s*:?/gi, "")
  .replace(/\s{2,}/g, " ")
  .trim();
export const money = (n) =>
  Number.isFinite(n)
    ? "Rp" + n.toLocaleString("id-ID")
    : "Harga belum tersedia";
export function priceLabel({ min, max } = {}, { compact = false } = {}) {
  if (Number.isFinite(min) && Number.isFinite(max)) {
    if (compact) {
      return min === max ? money(min) : money(min) + "-" + max.toLocaleString("id-ID");
    }
    return min === max
      ? "Harga menu · " + money(min)
      : "Rentang harga · " + money(min) + "–" + money(max);
  }
  if (Number.isFinite(min)) return "Mulai " + money(min);
  if (Number.isFinite(max)) return "Hingga " + money(max);
  return "Harga belum tersedia";
}
const accentColors = [c.violet, "#8F70C3", c.teal, "#85CBB6", "#EACA62"];
export function ContentPattern() {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      testID="content-pattern"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        overflow: "hidden",
      }}
    >
      {Array.from({ length: 24 }, (_, index) => (
        <View
          key={index}
          style={{
            width: 28,
            height: 28,
            borderWidth: 1,
            borderRadius: 7,
            borderColor: index % 3 ? "#8366A628" : "#C472542B",
            transform: [{ rotate: "45deg" }],
            position: "absolute",
            top: Math.floor(index / 4) * 43 - 8,
            right: (index % 4) * 31 - 11 + (Math.floor(index / 4) % 2) * 13,
          }}
        />
      ))}
    </View>
  );
}
export function Panel({ children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: c.white,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 14,
          padding: 12,
          gap: 9,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function LocationFilter({ areas, onPress }) {
  const summary =
    areas.length > 2
      ? areas.length + " daerah dipilih"
      : areas.join(", ") || "Semua daerah";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Filter daerah · " + summary}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.teal,
        backgroundColor: pressed ? "#14776F16" : "transparent",
      })}
    >
      <View
        style={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: 8,
          backgroundColor: "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="map-marker-outline" color={c.teal} size={19} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T
          style={{
            fontFamily: bold,
            fontSize: 13,
            lineHeight: 18,
            color: c.teal,
          }}
        >
          Filter daerah
        </T>
        {areas.length > 0 && (
          <T style={{ fontSize: 12, lineHeight: 17, color: c.ink }}>{summary}</T>
        )}
      </View>
      <Icon name="filter-variant" color={c.teal} size={20} />
    </Pressable>
  );
}
export function AccentBand() {
  return (
    <View
      accessible={false}
      pointerEvents="none"
      style={{ height: 4, flexDirection: "row", overflow: "hidden" }}
    >
      {Array.from({ length: 20 }, (_, index) => (
        <View
          key={index}
          style={{
            height: 4,
            flex: index % 5 === 0 ? 2 : 1,
            backgroundColor: accentColors[index % 5],
          }}
        />
      ))}
    </View>
  );
}
export function T({ children, style, ...rest }) {
  return (
    <Text
      {...rest}
      style={[
        { color: c.ink, fontFamily: family, fontSize: 15, lineHeight: 23 },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Title({
  children,
  small = false,
  inverse = false,
  display = false,
  screen = false,
}) {
  return (
    <T
      accessibilityRole="header"
      style={{
        fontFamily: Platform.select({
          ios: "Georgia",
          android: "serif",
          web: "Georgia",
        }),
        fontWeight: "bold",
        fontSize: screen ? 18 : display ? 34 : small ? 22 : 28,
        lineHeight: screen ? 24 : display ? 39 : small ? 28 : 34,
        letterSpacing: screen ? -0.2 : -0.8,
        color: inverse ? "#FFFAED" : c.ink,
      }}
    >
      {children}
    </T>
  );
}
export function PhotoFeature({
  source,
  title,
  subtitle,
  onPress,
  height = 286,
}) {
  const photo = (
    <View
      style={{
        minHeight: height,
        justifyContent: "flex-end",
        backgroundColor: c.ink,
      }}
    >
      <Image
        accessible={false}
        source={source}
        resizeMode="cover"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
        }}
      />
      <LinearGradient
        colors={["transparent", "#22150F20", "#22150FF5"]}
        locations={[0, 0.37, 1]}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          gap: 12,
          padding: 20,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <T style={{ fontFamily: bold, color: "#FFD695", fontSize: 12 }}>
            {subtitle}
          </T>
          <Title inverse display>
            {title}
          </Title>
        </View>
        {onPress && (
          <View
            style={{
              width: 43,
              height: 43,
              borderRadius: 22,
              backgroundColor: c.paper,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="arrow-top-right" size={21} color={c.ink} />
          </View>
        )}
      </View>
    </View>
  );
  const frameStyle = {
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#523C34",
  };
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [frameStyle, pressed && { opacity: 0.86 }]}
    >
      {photo}
    </Pressable>
  ) : (
    <View style={frameStyle}>{photo}</View>
  );
}
export function Label({ children }) {
  return (
    <T
      style={{
        color: c.brick,
        fontFamily: bold,
        fontSize: 13,
        lineHeight: 19,
      }}
    >
      {children}
    </T>
  );
}
export function Button({
  children,
  onPress,
  alt = false,
  disabled = false,
  icon,
  compact = false,
  selected,
  tone,
}) {
  const reduceMotion = useReducedMotion();
  const [focused, setFocused] = React.useState(false);
  const tones = {
    map: { fill: c.teal, pale: "#DBEFE7", text: "#174C45" },
    category: { fill: c.violet, pale: "#ECE3F6", text: c.violet },
    danger: { fill: "#9D2F40", pale: "#F8E4E8", text: "#842F3E" },
  };
  const accent = tones[tone];
  const color = disabled
    ? c.muted
    : alt && !selected
      ? accent?.text || c.ink
      : c.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      aria-pressed={selected}
      accessibilityLabel={typeof children === "string" ? children : undefined}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => ({
        outlineWidth: Platform.OS === "web" && focused ? 2 : undefined,
        outlineColor: c.teal,
        outlineOffset: 2,
        backgroundColor: disabled
          ? c.tan
          : selected
            ? accent?.fill || c.violet
            : alt
              ? accent?.pale || "#FFF8EF"
              : accent?.fill || c.brick,
        opacity: pressed ? 0.87 : 1,

        borderWidth: 1,
        borderColor: disabled
          ? c.line
          : alt && !selected
            ? accent
              ? accent.text + "78"
              : c.line
            : accent?.fill || (selected ? c.violet : c.brick),
        borderRadius: compact ? 8 : 10,
        flexGrow: compact ? 1 : 0,
        minHeight: 48,
        paddingVertical: 11,
        paddingHorizontal: compact ? 15 : 18,
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
        justifyContent: "center",
      })}
    >
      {({ pressed }) => (
        <Animated.View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            flexShrink: 1,
            minWidth: 0,
            transform: [{ scale: pressed && !reduceMotion ? 0.98 : 1 }],
            transitionProperty: reduceMotion ? "none" : "transform",
            transitionDuration: "115ms",
            transitionTimingFunction: "ease-out",
          }}
        >
          {icon && <Icon name={icon} size={18} color={color} accessible={false} importantForAccessibility="no" />}
          <T
            style={{
              fontFamily: bold,
              fontSize: compact ? 13 : 15,
              color,
              flexShrink: 1,
              textAlign: "center",
            }}
          >
            {children}
          </T>
        </Animated.View>
      )}
    </Pressable>
  );
}
export function Input({ label, ...props }) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ gap: 4 }}>
      {label && <T style={{ fontFamily: bold, fontSize: 13 }}>{label}</T>}
      <TextInput
        accessibilityLabel={label || props.placeholder}
        placeholderTextColor={c.muted}
        {...props}
        onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
        style={{
          minHeight: 50,
          ...(props.multiline && { minHeight: 104, paddingVertical: 12, textAlignVertical: "top" }),
          borderWidth: 1,
          borderColor: focused ? c.teal : c.line,
          outlineWidth: Platform.OS === "web" && focused ? 2 : undefined,
          outlineColor: c.teal,
          outlineOffset: 2,
          paddingHorizontal: 15,
          borderRadius: 12,
          backgroundColor: "#FFFCF6",
          fontFamily: family,
          fontSize: 15,
          color: c.ink,
        }}
      />
    </View>
  );
}
export function Row({
  name,
  caption,
  onPress,
  icon = "map-marker-outline",
  img,
  imageUri,
  illustration,
  selected,
}) {
  const [failedUri, setFailedUri] = React.useState(null);
  const thumbnail = imageUri && imageUri !== failedUri ? { uri: mediaUrl(imageUri) } : img;
  const inside = (
    <>
      <View
        style={{
          width: 48,
          flexShrink: 0,
          height: 52,
          borderRadius: 9,
          backgroundColor: c.tan,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {thumbnail ? (
          <Image
            accessible={false}
            source={thumbnail}
            onError={() => setFailedUri(imageUri)}
            resizeMode="cover"
            style={{ width: "100%", height: "100%" }}
          />
        ) : illustration && hasMenuIllustration(illustration) ? (
          <MenuIllustration name={illustration} decorative />
        ) : (
          <Icon name={icon} size={24} color={c.brick} accessible={false} importantForAccessibility="no" />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={{ fontFamily: bold }}>{name}</T>
        {!!caption && (
          <T style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>
            {caption}
          </T>
        )}
      </View>
      {onPress && <Icon name="chevron-right" size={19} color={c.muted} accessible={false} importantForAccessibility="no" />}
    </>
  );
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? [name, caption].filter(Boolean).join(", ") : undefined}
      accessibilityState={selected == null ? undefined : { selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        gap: 13,
        alignItems: "center",
        padding: 10,
        marginBottom: 5,
        borderWidth: 1,
        borderRadius: 12,
        borderColor: selected ? c.teal : c.line,
        backgroundColor: pressed ? c.tan : selected ? "#E6F3EC" : c.white,
      })}
    >
      {inside}
    </Pressable>
  );
}
export function Hero({ dish, height = 214, uri }) {
  const [failedUri, setFailedUri] = React.useState(null);
  const source = uri && failedUri !== uri ? { uri: mediaUrl(uri) } : photos[dish];
  return source ? (
    <Image
      accessibilityLabel={"Ilustrasi hidangan " + (dish || "kuliner")}
      style={{
        width: "100%",
        height,
        borderRadius: 14,
        backgroundColor: c.tan,
      }}
      resizeMode="cover"
      source={source}
      onError={() => setFailedUri(uri)}
    />
  ) : hasMenuIllustration(dish) ? (
    <View style={{ borderRadius: 14, overflow: "hidden" }}>
      <MenuIllustration name={dish} height={height} />
    </View>
  ) : (
    <Atlas height={height} />
  );
}
export function Atlas({ height = 175 }) {
  return (
    <View
      accessibilityLabel="Peta kepulauan Indonesia"
      style={{
        height,
        backgroundColor: c.green,
        borderRadius: 15,
        overflow: "hidden",
        justifyContent: "center",
      }}
    >
      <SvgXml
        xml={mapXml}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
      />
    </View>
  );
}
export function Banner({ text, action, onPress, busy = false }) {
  return (
    <View
      accessibilityLiveRegion="polite"
      aria-busy={busy}
      style={{ padding: 15, gap: 9, borderRadius: 12, backgroundColor: c.tan }}
    >
      {busy && <ActivityIndicator color={c.brick} />}
      <T>{text}</T>
      {action && (
        <Button alt onPress={onPress}>
          {action}
        </Button>
      )}
    </View>
  );
}
export function Wrap({ children, style }) {
  return (
    <View style={[{ flexDirection: "row", flexWrap: "wrap", gap: 7 }, style]}>
      {children}
    </View>
  );
}
export function Frame({
  children,
  title,
  kicker,
  back,
  brand = false,
  footer,
}) {
  return (
    <SafeAreaView
      edges={
        footer ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]
      }
      style={{ flex: 1, backgroundColor: c.paper }}
    >
      {(back || brand) && (
        <View>
          <View
            style={{
              backgroundColor: c.masthead,
              paddingHorizontal: 22,
              paddingTop: 16,
              paddingBottom: 5,
              alignItems: "center",
            }}
          >
            <Brand />
          </View>
          <AccentBand />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <ContentPattern />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 22,
            paddingTop: 16,
            paddingBottom: 46,
            gap: 15,
            width: "100%",
            maxWidth: 700,
            alignSelf: "center",
          }}
        >
          {back && (
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              style={{
                minWidth: 48,
                minHeight: 48,
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Icon name="arrow-left" size={20} color={c.violet} />
              <T style={{ color: c.violet, fontSize: 13 }}>Kembali</T>
            </Pressable>
          )}
          {(kicker || title) && (
            <View style={{ gap: 5 }}>
              {kicker && <Label>{kicker}</Label>}
              {title && <Title screen>{title}</Title>}
            </View>
          )}
          {children}
        </ScrollView>
      </View>
      {footer && (
        <View
          style={{
            paddingHorizontal: 22,
            paddingVertical: 10,
            backgroundColor: c.white,
            borderTopWidth: 1,
            borderColor: c.line,
          }}
        >
          {footer}
        </View>
      )}
    </SafeAreaView>
  );
}
