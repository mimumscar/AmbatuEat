import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, Platform } from "react-native";
import Constants from "expo-constants";
import SchematicMap from "./MapPanel.web";
import FoodPin, { groupPlaces } from "./FoodPin";
import MapView, { Callout, Marker, Polyline } from "react-native-maps";
import { clean, priceLabel } from "./ui";

export default function MapPanel(props) {
  if (Platform.OS === "android" && Constants.executionEnvironment !== "storeClient" && !Constants.expoConfig?.extra?.hasAndroidMapsKey) {
    return <SchematicMap {...props} />;
  }
  return <NativeMap {...props} />;
}

function NativeMap({
  points,
  onPick,
  center,
  user,
  route = false,
  focus,
  bottomInset = 0,
  walkingPath,
}) {
  const map = useRef(null);
  const [zoom, setZoom] = useState("near");
  const [ready, setReady] = useState(false);
  const overview = useRef(false);
  const wide = !route && zoom === "city";
  const foodPins = !route && zoom === "food";
  const fitRoute = useCallback(() => {
    if (ready && route && points.length > 1) {
      map.current?.fitToCoordinates(
        walkingPath?.length ? walkingPath.concat(points.map((p) => p.location)) : points.map((p) => p.location),
        {
          edgePadding: { top: 25, bottom: 25, left: 28, right: 28 },
          animated: false,
        },
      );
    }
  }, [ready, route, points, walkingPath]);
  useEffect(fitRoute, [fitRoute]);
  useEffect(() => {
    if (ready && center && !route)
      map.current?.animateToRegion(
        { ...center, latitudeDelta: 0.06, longitudeDelta: 0.06 },
        0,
      );
  }, [ready, center, route]);
  useEffect(() => {
    if (!ready || route || center || overview.current) return;
    const coordinates = groupPlaces(points).map((place) => place.location);
    if (!coordinates.length) return;
    overview.current = true;
    if (coordinates.length > 1) {
      map.current?.fitToCoordinates(coordinates, {
        edgePadding: { top: 90, bottom: 24, left: 24, right: 24 },
        animated: false,
      });
    } else {
      map.current?.animateToRegion({
        ...coordinates[0], latitudeDelta: 0.065, longitudeDelta: 0.065,
      }, 0);
    }
  }, [ready, route, center, points]);
  const groups = wide ? groupPlaces(points) : points;
  return (
    <MapView
      ref={map}
      style={{ flex: 1 }}
      mapPadding={{ top: 0, bottom: bottomInset, left: 0, right: 0 }}
      initialRegion={{
        latitude: -7.795,
        longitude: 110.365,
        latitudeDelta: 0.065,
        longitudeDelta: 0.065,
        ...center,
      }}
      showsUserLocation={!!user}
      showsMyLocationButton={false}
      onMapReady={() => setReady(true)}
      onLayout={fitRoute}
      onRegionChangeComplete={(r) =>
        setZoom(
          r.longitudeDelta > 3
            ? "city"
            : r.longitudeDelta > 0.16
              ? "food"
              : "near",
        )
      }
    >
      {route && (walkingPath?.length ?? points.length) > 1 && (
        <Polyline
          coordinates={walkingPath ?? points.map((p) => p.location)}
          strokeColor="#14776F"
          strokeWidth={3}
          lineDashPattern={walkingPath ? undefined : [6, 4]}
        />
      )}
      {groups
        .filter((p) => p.location)
        .map((p, i) => {
          const showPrice = !wide && !foodPins && !route && focus === p.id;
          return (
            <Marker
              key={String(p.id) + (route ? "-route" : "-" + zoom)}
              coordinate={p.location}
              title={wide ? p.city || "Daerah lain" : clean(p.name)}
              description={wide ? p.count + " tempat" : undefined}
              pinColor={focus === p.id || route ? "#593E98" : "#A44029"}
              onPress={() => {
                if (wide)
                  map.current?.animateToRegion(
                    {
                      ...p.location,
                      latitudeDelta: 0.07,
                      longitudeDelta: 0.07,
                    },
                    240,
                  );
                else onPick?.(p);
              }}
            >
              <View style={{ alignItems: "center" }}>
                <FoodPin
                  place={p}
                  selected={focus === p.id}
                  order={route ? i + 1 : undefined}
                  count={wide ? p.count : undefined}
                />
                {showPrice && (
                  <Text
                    style={{
                      backgroundColor: "#FFFCF6",
                      color: "#322642",
                      fontSize: 11,
                      fontWeight: "700",
                      textAlign: "center",
                      paddingHorizontal: 5,
                      borderRadius: 4,
                    }}
                  >
                    {priceLabel(p.price_range || undefined, { compact: true })}
                  </Text>
                )}
              </View>
              {!wide && !route && (
                <Callout>
                  <View style={{ minWidth: 130, maxWidth: 220, padding: 6 }}>
                    <Text style={{ fontWeight: "700", textAlign: "center" }}>
                      {clean(p.name)}
                    </Text>
                    <Text style={{ textAlign: "center" }}>
                      {priceLabel(p.price_range || undefined, { compact: true })}
                    </Text>
                  </View>
                </Callout>
              )}
            </Marker>
          );
        })}
    </MapView>
  );
}
