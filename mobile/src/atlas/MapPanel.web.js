import React, { useState } from "react";
import { View, Pressable } from "react-native";
import Svg, { Rect, Path, Polyline } from "react-native-svg";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { T, clean, c, priceLabel } from "./ui";
import FoodPin, { groupPlaces } from "./FoodPin";
export default function MapPanel({
  points,
  onPick,
  focus,
  route,
  zoomControls = false,
  bottomInset = 0,
  user,
  walkingPath,
}) {
  const [zoom, setZoom] = useState(0);
  const selectedPlace = zoomControls && points.find((p) => p.id === focus);
  const all = points.filter((p) => p.location);
  const pins = zoom === 2 ? groupPlaces(all) : all.slice(0, 100);
  const routePoints = walkingPath ?? all.map((p) => p.location);
  const coordinates = all.map((p) => p.location).concat(walkingPath || []);
  if (user) coordinates.push(user);
  const latitudes = coordinates.map((point) => point.latitude);
  const longitudes = coordinates.map((point) => point.longitude);
  const lats = [Math.min(...latitudes), Math.max(...latitudes)];
  const lons = [Math.min(...longitudes), Math.max(...longitudes)];
  const scale = [65, 47, 31][zoom];
  const pos = (v, [min, max]) =>
    !Number.isFinite(min) || min === max
      ? 50
      : 50 -
        scale / 2 +
        (scale * (v - min)) / (max - min);
  return (
    <View style={{ flex: 1, backgroundColor: "#E9E5D0", overflow: "hidden" }}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 450"
        preserveAspectRatio="none"
      >
        <Rect width="400" height="450" fill="#E9E5D0" />
        <Path
          d="M0 20L100 40 140 115 110 160 15 170Z M260 300L365 275 400 365 294 390Z"
          fill="#C4D3AE"
        />
        <Path
          d="M200 -20 Q110 75 218 155 T176 312 T300 460"
          stroke="#A5CAC5"
          strokeWidth="13"
          fill="none"
        />
        {Array.from({ length: 14 }, (_, i) => (
          <Path
            key={i}
            d={"M-10 " + i * 40 + "l420 -85 M" + i * 48 + " -10l-115 480"}
            stroke="#FCFAEF"
            strokeWidth="5"
          />
        ))}
        {route && routePoints.length > 1 && (
          <Polyline
            points={routePoints
              .map((p) =>
                [
                  pos(p.longitude, lons) * 4,
                  (100 - pos(p.latitude, lats)) * 4.5,
                ].join(","),
              )
              .join(" ")}
            fill="none"
            stroke={c.teal}
            strokeWidth={5}
            strokeDasharray="7 4"
          />
        )}
      </Svg>
      {pins.map((p, index) => (
        <Pressable
          key={p.id}
          onPress={() => {
            if (zoom === 2) setZoom(1);
            onPick?.(p);
          }}
          accessibilityRole={onPick ? "button" : undefined}
          accessibilityLabel={
            zoom === 2
              ? (p.city || "Daerah lain") + ", " + p.count + " tempat"
              : clean(p.name)
          }
          style={{
            position: "absolute",
            left: pos(p.location.longitude, lons) + "%",
            top: 100 - pos(p.location.latitude, lats) + "%",
            marginTop: -32,
            marginLeft: -19,
            alignItems: "center",
          }}
        >
          {zoomControls || zoom > 0 ? (
            <FoodPin
              place={p}
              selected={focus === p.id}
              count={zoom === 2 ? p.count : undefined}
            />
          ) : (
            <Icon
              name="map-marker"
              color={focus === p.id || route ? c.violet : c.brick}
              size={38}
            />
          )}
          {route && (
            <T
              style={{
                position: "absolute",
                top: 3,
                width: 38,
                color: c.white,
                textAlign: "center",
                fontSize: 11,
                lineHeight: 18,
              }}
            >
              {index + 1}
            </T>
          )}
        </Pressable>
      ))}
      {user && (
        <View
          accessible
          accessibilityLabel="Lokasi kamu"
          pointerEvents="none"
          style={{
            position: "absolute", left: pos(user.longitude, lons) + "%",
            top: 100 - pos(user.latitude, lats) + "%",
            marginLeft: -7, marginTop: -7, width: 14, height: 14,
            borderRadius: 7, borderWidth: 2, borderColor: c.white, backgroundColor: "#246CCD",
          }}
        />
      )}
      {selectedPlace && zoom < 2 && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: bottomInset + 56,
            left: 8,
            right: 8,
            alignItems: "center",
          }}
        >
          <T
            style={{
              fontSize: 12,
              lineHeight: 17,
              textAlign: "center",
              backgroundColor: c.paper,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderColor: c.muted,
              borderWidth: 1,
              borderRadius: 6,
            }}
          >
            {priceLabel(selectedPlace.price_range || undefined, { compact: true })}
          </T>
        </View>
      )}
      {zoomControls && (
        <View
          style={{
            position: "absolute",
            bottom: bottomInset + 8,
            right: 10,
            flexDirection: "row",
            backgroundColor: c.paper,
            borderColor: c.muted,
            borderWidth: 1,
            borderRadius: 12,
          }}
        >
          {[
            ["Perbesar peta", "plus", -1],
            ["Perkecil peta", "minus", 1],
          ].map(([label, icon, delta]) => {
            const disabled = zoom + delta < 0 || zoom + delta > 2;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                disabled={disabled}
                onPress={() => setZoom(zoom + delta)}
                style={{
                  width: 42,
                  height: 42,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: disabled ? 0.35 : 1,
                }}
              >
                <Icon name={icon} size={19} color={c.violet} />
              </Pressable>
            );
          })}
        </View>
      )}
      <T
        style={{
          position: "absolute",
          bottom: bottomInset + 6,
          left: 8,
          color: c.muted,
          fontSize: 11,
        }}
      >
        Skema lokasi · pratinjau web
      </T>
    </View>
  );
}
