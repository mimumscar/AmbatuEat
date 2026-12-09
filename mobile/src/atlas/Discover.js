import React, { useEffect, useMemo, useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  Share,
  View,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import MapPanel from "./MapPanel";
import ExploreSheet from "./ExploreSheet";
import {
  Banner,
  AccentBand,
  Brand,
  LocationFilter,
  Panel,
  Button,
  Frame,
  Hero,
  Input,
  Label,
  Row,
  T,
  Wrap,
  bold,
  c,
  clean,
  money,
  photos,
  priceLabel,
} from "./ui";
import { useAtlas } from "./store";
import { areas, classify, km } from "./data";
import { MotionContent } from "./MotionContent";
import { MenuNutrition } from "./MenuNutrition";
import { locate } from "./Access";
import { AutomaticWalkingCalories } from "./PartnerNutrition";
import { mediaUrl, placeDetail } from "./service";
export { Calories } from "./PartnerNutrition";
const inArea = (areas, city) => !areas.length || areas.includes(city);
const servingSizes = {
  "es teh": "200–300 ml",
  kopi: "120–200 ml",
  "mi kocok": "300–450 g",
  seblak: "250–400 g",
  "nasi putih": "120–180 g",
};
const servingFormats = {
  bakmi: "1 mangkuk",
  "mi kocok": "1 mangkuk",
  rawon: "1 mangkuk",
  tekwan: "1 mangkuk",
  "coto makassar": "1 mangkuk",
  seblak: "1 mangkuk",
};
export function Explore({ navigation: n, route }) {
  const a = useAtlas();
  const [q, search] = useState(""),
    [picked, pick] = useState(null),
    [sheetReset, resetSheet] = useState(0),
    [cheap, price] = useState(false),
    [near, setNear] = useState(false),
    [locating, setLocating] = useState(false),
    [locationError, setLocationError] = useState(""),
    [center, setCenter] = useState(null);
  const areaKey = a.prefs.areas.join("|");
  const [lastAreaKey, setLastAreaKey] = useState(areaKey);
  if (areaKey !== lastAreaKey) {
    setLastAreaKey(areaKey);
    pick(null);
    setCenter(null);
    setNear(false);
  }
  const target = route.params?.target;
  const [lastTarget, setLastTarget] = useState(null);
  const targetKey = route.params?.targetKey ?? target;
  if (target && targetKey !== lastTarget) {
    setLastTarget(targetKey);
    search(clean(target.name));
    pick(target);
    setCenter(target.location);
    price(false);
    setNear(false);
    resetSheet((v) => v + 1);
  }
  const rows = useMemo(() => a.list.filter(
      (p) =>
        (p.id === picked?.id || inArea(a.prefs.areas, p.city)) &&
        [clean(p.name), p.city, ...(p.food_names || p.menus?.map((m) => clean(m.name)) || [])]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (!cheap || (p.price_range?.min != null && p.price_range.min <= 20000)),
    ), [a.list, a.prefs.areas, q, cheap, picked]);
  const shown = near && a.coords
    ? rows.filter((place) => place.location).sort(
        (first, second) => km(a.coords, first.location) - km(a.coords, second.location),
      )
    :
    picked && rows.find((p) => p.id === picked.id)
      ? [picked, ...rows.filter((p) => p.id !== picked.id)]
      : rows;
  async function nearest() {
    if (locating) return;
    if (near) {
      setNear(false);
      setCenter(null);
      return;
    }
    setLocating(true);
    setLocationError("");
    try {
      const position = a.coords || await locate(a);
      setNear(true);
      pick(null);
      setCenter({ latitude: position.latitude, longitude: position.longitude });
      resetSheet((key) => key + 1);
    } catch (error) {
      setLocationError(error.message);
    } finally {
      setLocating(false);
    }
  }
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.paper }}
    >
      <View
        style={{
          paddingTop: 16,
          paddingBottom: 5,
          backgroundColor: c.masthead,
          paddingHorizontal: 22,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <Brand />
      </View>
      <AccentBand />
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6, gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Input
            accessibilityLabel="Cari tempat atau hidangan"
            placeholder="Cari kuliner…"
            value={q}
            onChangeText={(value) => {
              search(value);
              pick(null);
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Filter daerah, " + (a.prefs.areas.join(", ") || "semua daerah")}
          onPress={() => n.navigate("Daerah", { scope: "Jelajah" })}
          style={({ pressed }) => ({
            width: 44, minHeight: 48, alignItems: "center", justifyContent: "center",
            borderRadius: 8,
            borderWidth: 1,
            borderColor: c.teal,
            backgroundColor: pressed || a.prefs.areas.length ? c.mint : "transparent",
          })}
        >
          <Icon name="filter-variant" color={c.teal} size={24} />
        </Pressable>
        <View>
          <Button compact alt tone="map" onPress={() => n.navigate("Jalur")}>
            Jalur
          </Button>
        </View>
      </View>
      <ExploreSheet
        resetKey={sheetReset}
        count={rows.length || (!a.loading && !a.catalogError) ? rows.length : null}
        map={(bottomInset) => (
          <MapPanel
            zoomControls
            bottomInset={bottomInset}
            points={shown}
            center={
              center ||
              (a.prefs.areas.length === 1
                ? rows.find((p) => p.location)?.location
                : a.prefs.areas.length === 0 ? a.coords : null)
            }
            user={a.coords}
            focus={picked?.id}
            onPick={(p) => {
              pick(p);
              resetSheet((v) => v + 1);
            }}
          />
        )}
        data={shown}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={
          <View style={{ paddingTop: 3, paddingBottom: 12 }}>
              <Wrap style={{ gap: 8 }}>
                <Button
                  compact
                  alt
                  tone="map"
                  selected={cheap}
                  onPress={() => price(!cheap)}
                >
                  ≤ Rp20.000
                </Button>
                <Button compact alt tone="map" icon="crosshairs-gps"
                  selected={near} disabled={locating} onPress={nearest}>
                  {locating ? "Mencari lokasi…" : "Resto terdekat"}
                </Button>
              </Wrap>
              {!!a.catalogError && shown.length > 0 && (
                <Banner text="Daftar dari server belum bisa dimuat. Tempat yang tersedia di perangkat masih ditampilkan."
                  action="Coba lagi" onPress={a.reload} />
              )}
              {!!locationError && <Banner text={locationError} />}
          </View>
        }
        ListEmptyComponent={
          a.loading ? (
            <Banner busy text="Memuat tempat…" />
          ) : a.catalogError ? (
            <Banner
              text={a.catalogError}
              action="Coba lagi"
              onPress={a.reload}
            />
          ) : (
            <Banner
              text="Belum ada tempat yang cocok."
              action="Atur ulang pencarian"
              onPress={() => {
                search("");
                price(false);
                a.edit(() => ({ areas: [] }));
              }}
            />
          )
        }
        renderItem={({ item: p }) => (
            <ExplorePlaceRow
              place={p}
              distance={near ? km(a.coords, p.location) : null}
              onPress={() => n.navigate("Tempat", { id: p.id })}
            />
        )}
      />
    </SafeAreaView>
  );
}
function ExplorePlaceRow({ place, onPress, distance }) {
  const [failedUri, setFailedUri] = useState(null);
  const uri = mediaUrl(place.photo_url);
  const photo = uri && uri !== failedUri ? { uri } : photos[classify(place.name) || place.food_names?.[0]];
  const name = clean(place.name);
  const price = priceLabel(place.price_range || undefined);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, place.city, price].filter(Boolean).join(", ")}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 10,
        backgroundColor: pressed ? "#E7F4ED" : c.white,
        borderTopWidth: 1,
        borderColor: c.line,
      })}
    >
      <View
        style={{
          width: 54,
          height: 54,
          borderRadius: 10,
          overflow: "hidden",
          backgroundColor: "#E7F4ED",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {photo ? (
          <Image alt="" source={photo} onError={() => setFailedUri(uri)} style={{ width: "100%", height: "100%" }} />
        ) : (
          <Icon name="map-marker-outline" size={28} color={c.brick} />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={{ fontFamily: bold, fontSize: 15 }}>{name}</T>
        {!!place.city && <T style={{ color: c.muted, fontSize: 12 }}>{place.city}</T>}
        <T style={{ color: c.teal, fontSize: 13 }}>{price}</T>
        {distance != null && (
          <T style={{ color: c.muted, fontSize: 12 }}>
            {distance.toLocaleString("id-ID", { maximumFractionDigits: 2 })} km garis lurus
          </T>
        )}
      </View>
      <Icon name="chevron-right" size={19} color={c.teal} />
    </Pressable>
  );
}
export function Region({ navigation: n, route }) {
  const a = useAtlas();
  const [selected, choose] = useState(a.prefs.areas),
    [q, search] = useState(""),
    [island, setIsland] = useState("");
  const scope = route.params?.scope;
  const [saveError, setSaveError] = useState("");
  const options = Array.from(
    new Map(
      [
        ...areas,
        ...(route.params?.trailAreas || [])
          .filter((city) => !areas.some((o) => o[0] === city))
          .map((city) => [city, "Lainnya"]),
        ...a.list
          .filter((p) => p.city && !areas.some((o) => o[0] === p.city))
          .map((p) => [p.city, "Lainnya"]),
        ...(scope === "Katalog"
          ? a.dishes
              .filter((dish) => !areas.some(([area]) => area === dish.region))
              .map((dish) => [dish.region, "Lainnya"])
          : []),
      ].map((r) => [r[0], r]),
    ).values(),
  );
  const matchingAreas = options.filter(([city, islandName]) =>
    (!island || islandName === island) &&
    (city + " " + islandName).toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Frame
      title={scope ? "Daerah untuk " + scope : "Pilih daerah"}
      back={() => n.goBack()}
      footer={
        <Button
          icon="check"
          onPress={async () => {
            try {
              await a.edit(() => ({ areas: selected }));
              n.goBack();
            } catch {
              setSaveError("Filter belum tersimpan. Coba lagi.");
            }
          }}
        >
          {"Terapkan" +
            (selected.length
              ? " · " + selected.length + " daerah"
              : " · Semua daerah")}
        </Button>
      }
    >
      <T>Pilihan daerah berlaku di Jelajah, Katalog, dan Jalur.</T>
      {!!saveError && <Banner text={saveError} />}
      <Button alt tone="map" onPress={() => choose([])}>
        Pilih semua daerah
      </Button>
      <Input
        label="Cari kota atau pulau"
        value={q}
        onChangeText={search}
      />
      <Wrap>
        {["", ...new Set(options.map((o) => o[1]))].map((s) => (
          <Button
            compact
            alt
            key={s}
            selected={s === island}
            onPress={() => setIsland(s)}
          >
            {s || "Semua pulau"}
          </Button>
        ))}
      </Wrap>
      {!matchingAreas.length && (
        <Banner text="Daerah tidak ditemukan." action="Hapus pencarian" onPress={() => { search(""); setIsland(""); }} />
      )}
      {matchingAreas.map(([city, i]) => {
          const count = a.list.filter((r) => r.city === city).length;
          return (
            <Row
              key={city}
              name={city}
              icon={
                selected.includes(city)
                  ? "checkbox-marked-circle"
                  : "circle-outline"
              }
              selected={selected.includes(city)}
              caption={
                scope === "Jalur"
                  ? i
                  : i + " · " + (count ? count + " tempat" :
                    a.loading ? "Memuat tempat…" : a.catalogError ? "Daftar belum bisa dimuat" : "Belum ada tempat")
              }
              onPress={() =>
                choose((v) =>
                  v.includes(city) ? v.filter((x) => x !== city) : [...v, city],
                )
              }
            />
          );
        })}
    </Frame>
  );
}
export function Place({ navigation: n, route }) {
  return <PlaceBody key={route.params.id} navigation={n} route={route} />;
}
function PlaceBody({ navigation: n, route }) {
  const a = useAtlas(),
    id = route.params.id;
  const row = a.list.find((p) => p.id === id);
  const localMenu = row?.is_demo && row.menus ? row : null;
  const [data, update] = useState(null),
    [err, error] = useState(""),
    [reload, retry] = useState(0),
    [tab, setTab] = useState("Ringkasan");
  useEffect(() => {
    if (localMenu) return;
    let alive = true;
    placeDetail(id)
      .then((v) => alive && update(v))
      .catch((e) => alive && error(e.message));
    return () => {
      alive = false;
    };
  }, [id, reload, localMenu]);
  const menuData = localMenu || data;
  const [shareNotice, setShareNotice] = useState("");
  const p = menuData || row;
  const save = a.prefs.saved.includes(id);
  if (!p)
    return (
      <Frame back={() => n.goBack()}>
        <Banner
          text={err || "Memuat tempat…"}
          action={err ? "Coba lagi" : undefined}
          onPress={() => {
            error("");
            retry(reload + 1);
          }}
        />
      </Frame>
    );
  const name = clean(p.name),
    dish = classify(name) || p.food_names?.[0],
    distance = km(a.coords, p.location);
  async function sharePlace() {
    const message = [name, p.city].filter(Boolean).join(" · ");
    setShareNotice("");
    try {
      if (Platform.OS !== "web") {
        await Share.share({ message });
      } else if (globalThis.navigator?.share) {
        await globalThis.navigator.share({ text: message });
      } else if (globalThis.navigator?.clipboard?.writeText) {
        await globalThis.navigator.clipboard.writeText(message);
        setShareNotice("Nama dan kota disalin.");
      } else {
        setShareNotice(message);
      }
    } catch (error) {
      if (error.name !== "AbortError") setShareNotice(message);
    }
  }
  return (
    <Frame
      back={() => n.goBack()}
      kicker={[
        p.city,
        p.is_demo
          ? "Data simulasi"
          : p.is_verified
            ? "Terverifikasi"
            : "Belum terverifikasi",
      ]
        .filter(Boolean)
        .join(" · ")}
      title={name}
    >
      <Hero dish={dish} uri={p.photo_url} />
      <Wrap>
        <Button
          compact
          tone="category"
          icon={save ? "heart" : "heart-outline"}
          selected={save}
          onPress={() =>
            a.edit((v) => ({
              saved: v.saved.includes(id)
                ? v.saved.filter((x) => x !== id)
                : [...v.saved, id],
            }))
          }
        >
          {save ? "Tersimpan" : "Simpan tempat"}
        </Button>
        <Button
          compact
          alt
          tone="map"
          icon="share-variant-outline"
          onPress={sharePlace}
        >
          Bagikan
        </Button>
      </Wrap>
      {!!shareNotice && <Banner text={shareNotice} />}
      <Panel style={{ padding: 7 }}>
        <Wrap>
          {["Ringkasan", "Menu", "Cerita"].map((k) => (
            <Button
              key={k}
              compact
              alt
              tone="category"
              selected={k === tab}
              onPress={() => setTab(k)}
            >
              {k}
            </Button>
          ))}
        </Wrap>
      </Panel>
      <MotionContent key={tab}>
        {tab === "Ringkasan" && (
          <>
            <T>{clean(p.address) || "Alamat belum tersedia"}</T>
            <T>{clean(p.opening_hours) || "Jam operasional belum tersedia"}</T>
            <T>
              {money(p.price_range?.min)}
              {p.price_range?.max != null
                ? " – " + money(p.price_range.max)
                : ""}
            </T>
            {distance != null && <T>{distance.toFixed(1)} km garis lurus</T>}
            {distance > 0 && <AutomaticWalkingCalories distanceMeters={distance * 1000} straightLine />}
            {p.location && (
              <Button
                alt
                icon="map-marker-outline"
                onPress={() =>
                  n.navigate("Main", {
                    screen: "Jelajah",
                    params: { target: p, targetKey: new Date().getTime() },
                  })
                }
              >
                Lihat di peta
              </Button>
            )}
          </>
        )}
        {tab === "Cerita" ? (
          <T>
            {a.dishes.find((d) => d.name === dish)?.story ||
              "Cerita hidangan belum tersedia."}
          </T>
        ) : tab === "Menu" ? (
          <>
            <Label>Menu di tempat ini</Label>
            {err && !menuData ? (
              <Banner
                text={err}
                action="Coba lagi"
                onPress={() => {
                  error("");
                  retry(reload + 1);
                }}
              />
            ) : !menuData ? (
              <Banner busy text="Memuat menu…" />
            ) : menuData.menus.length ? (
              menuData.menus.map((m) => {
                const foodName = clean(m.food?.name || m.name);
                const catalogDish = a.dishes.find(
                  (item) => [item.name, item.asset_name, item.original_name].some(
                    (alias) => alias?.toLowerCase() === foodName.toLowerCase(),
                  ),
                );
                return (
                <Row
                  key={m.id}
                  name={clean(m.name)}
                  caption={[money(m.price?.amount), clean(m.portion)].filter(Boolean).join(" · ")}
                  icon="silverware"
                  img={photos[catalogDish?.asset_name || catalogDish?.name || foodName]}
                  imageUri={m.photo_url || m.food?.photo_url || catalogDish?.photo_url}
                  illustration={foodName}
                  onPress={() =>
                    n.navigate("Hidangan", {
                      name: foodName,
                      dishId: catalogDish?.id,
                      menu: m,
                      place: id,
                    })
                  }
                />
                );
              })
            ) : (
              <T>Menu belum diterbitkan.</T>
            )}
          </>
        ) : null}
      </MotionContent>
      <Button onPress={() => n.navigate("Editor", { initial: id })}>
        Tambah ke jalur
      </Button>
    </Frame>
  );
}
const categoryIcons = {
  Semua: "silverware-fork-knife",
  "Makanan berat": "rice",
  Jajanan: "food-croissant",
  Minuman: "cup-water",
  Manis: "cupcake",
};
const dishColors = {
  Gudeg: { paper: "#F0D7BE", ink: "#602C23" },
  Pempek: { paper: "#F7E7AF", ink: "#59430B" },
  Sate: { paper: "#D9ECDD", ink: "#245143" },
  Bakmi: { paper: "#EEE0F3", ink: "#5E376A" },
};
const cardColors = [
  { paper: "#F9EABB", ink: "#59430B" },
  { paper: "#E0F1E9", ink: "#245143" },
  { paper: "#F0E6F7", ink: "#5E376A" },
  { paper: "#E5EEF9", ink: "#294A72" },
  { paper: "#F8E4E8", ink: "#733548" },
];
export function Catalog({ navigation: n }) {
  const a = useAtlas();
  const { fontScale } = useWindowDimensions();
  const isAdmin = a.account?.role === "admin";
  const [q, setQ] = useState(""),
    [group, setGroup] = useState("Semua");
  const foods = a.dishes.filter(
    (d) =>
      (group === "Semua" || d.group === group) &&
      (!a.prefs.areas.length ||
        a.prefs.areas.includes(d.region) ||
        a.list.some(
          (p) => a.prefs.areas.includes(p.city) &&
            (classify(p.name) === d.name || p.food_names?.some((name) => name.toLowerCase() === d.name.toLowerCase())),
        )) &&
      d.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Frame brand title="Kuliner Nusantara">
      {!!a.dishError && <Banner text="Hidangan terbaru belum bisa dimuat." action="Coba lagi" onPress={a.reload} />}
      {isAdmin && (
        <Wrap>
          <Button compact alt tone="map" icon="store-plus-outline" onPress={() => n.navigate("Kelola", { kind: "restaurant" })}>
            Tambah restoran
          </Button>
          <Button compact alt tone="category" icon="plus" onPress={() => n.navigate("Kelola", { kind: "dish" })}>
            Tambah hidangan
          </Button>
        </Wrap>
      )}
      <Input label="Cari hidangan" value={q} onChangeText={setQ} />
      <LocationFilter
        areas={a.prefs.areas}
        onPress={() => n.navigate("Daerah", { scope: "Katalog" })}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={{ gap: 8, paddingBottom: 5 }}
      >
        {Object.entries(categoryIcons).map(([v, icon]) => (
          <Button
            key={v}
            compact
            alt
            icon={icon}
            tone="category"
            selected={v === group}
            onPress={() => setGroup(v)}
          >
            {v}
          </Button>
        ))}
      </ScrollView>
      {foods.length ? (
          <Wrap style={{ gap: 10 }}>
            {foods.map((d, index) => {
              const color = dishColors[d.name] || cardColors[index % cardColors.length];
              const assetName = d.asset_name || d.name;
              return (
              <View key={d.id || d.name} style={{ width: fontScale >= 1.4 ? "100%" : "48%", gap: 5 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={d.name + ", " + d.region}
                style={({ pressed }) => ({
                  borderRadius: 15,
                  borderColor: color.ink,
                  borderWidth: 1,
                  overflow: "hidden",
                  backgroundColor: color.paper,
                  opacity: pressed ? 0.78 : 1,
                })}
                onPress={() => n.navigate("Hidangan", { name: d.name, dishId: d.id })}
              >
                {d.photo_url ? (
                  <Hero dish={assetName} uri={d.photo_url} height={112} />
                ) : photos[assetName] ? (
                  <Image
                    accessible={false}
                    source={photos[assetName]}
                    resizeMode="cover"
                    style={{ width: "100%", height: 112 }}
                  />
                ) : (
                  <View
                    style={{
                      height: 112,
                      backgroundColor: color.paper,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon
                      name={categoryIcons[d.group]}
                      size={34}
                      color={color.ink}
                    />
                  </View>
                )}
                <View style={{ padding: 10 }}>
                  <T
                    numberOfLines={2}
                    style={{
                      color: color.ink,
                      fontFamily: bold,
                      fontSize: 17,
                      lineHeight: 23,
                      minHeight: fontScale >= 1.4 ? undefined : 46,
                    }}
                  >
                    {d.name}
                  </T>
                  <T
                    numberOfLines={1}
                    style={{
                      color: color.ink,
                      fontSize: 13,
                      lineHeight: 19,
                      minHeight: fontScale >= 1.4 ? undefined : 19,
                    }}
                  >
                    {d.region}
                  </T>
                  <T numberOfLines={2} style={{ color: color.ink, fontSize: 12, lineHeight: 17, minHeight: fontScale >= 1.4 ? undefined : 34, marginTop: 4 }}>
                    {d.story.split(/(?<=\.)\s/)[0]}
                  </T>
                </View>
              </Pressable>
              {isAdmin && d.id && a.catalogManaged && (
                <Wrap style={{ gap: 4 }}>
                  <Button compact alt onPress={() => n.navigate("Kelola", { kind: "dish", dish: d })}>Edit</Button>
                  <Button compact alt tone="danger" onPress={() => n.navigate("Kelola", { kind: "delete", dish: d })}>Hapus</Button>
                </Wrap>
              )}
              </View>
              );
            })}
          </Wrap>
      ) : (
        <Banner
          text="Belum ada hidangan untuk pilihan ini."
          action="Atur ulang"
          onPress={() => {
            setQ("");
            setGroup("Semua");
            a.edit(() => ({ areas: [] }));
          }}
        />
      )}
    </Frame>
  );
}
export function Dish({ navigation: n, route }) {
  const a = useAtlas();
  const { name, menu, place, dishId } = route.params;
  const portion = clean(menu?.portion);
  const foodKey = (menu?.food?.name || name).trim().toLowerCase();
  const servingSize = servingSizes[foodKey];
  const d = a.dishes.find((v) => dishId ? v.id === dishId : v.name.toLowerCase() === name.toLowerCase());
  const estimatedPortion = servingFormats[foodKey] || (d?.group === "Minuman" ? "1 gelas" : "1 sajian");
  const matchesFood = (food) => [name, d?.name, d?.asset_name, d?.original_name].some(
    (alias) => alias && alias.toLowerCase() === food?.toLowerCase(),
  );
  const [near, set] = useState(false);
  const matches = a.list.filter(
    (p) =>
      p.id === place ||
      classify(p.name) === name ||
      p.food_names?.some(matchesFood) ||
      p.menus?.some((m) => matchesFood(m.food?.name)),
  );
  if (near && a.coords)
    matches.sort(
      (x, y) =>
        (km(a.coords, x.location) ?? Infinity) -
        (km(a.coords, y.location) ?? Infinity),
    );
  const visiblePlaces = matches.filter(
    (p) =>
      p.id === place ||
      near ||
      !d ||
      p.food_names?.some(matchesFood) ||
      ["Nusantara", "Jawa"].includes(d.region) ||
      p.city === d.region,
  );
  const pinTarget =
    visiblePlaces.find((p) => p.id === place && p.location) ||
    visiblePlaces.find((p) => p.location);
  return (
    <Frame
      back={() => n.goBack()}
      kicker={d?.region || menu?.food?.origin_region || "Katalog hidangan"}
      title={name}
    >
      <Hero dish={d?.asset_name || d?.name || name} uri={menu?.photo_url || menu?.food?.photo_url || d?.photo_url} />
      <Label>Cerita hidangan</Label>
      {(d?.story || menu?.food?.cultural_story || "Cerita belum tersedia.")
        .split("\n\n")
        .map((paragraph) => <T key={paragraph}>{paragraph}</T>)}
      <Label>Porsi</Label>
      <T>{portion || "Perkiraan " + estimatedPortion}</T>
      {servingSize && <T>Perkiraan ukuran {servingSize} per sajian</T>}
      {menu?.nutrition?.calories_kcal != null && (
        <>
          <Label>Gizi dari data menu</Label>
          <T>Energi {menu.nutrition.calories_kcal} kkal</T>
        </>
      )}
      <MenuNutrition key={foodKey} query={d?.name || menu?.food?.name || name} />
      <Label>Dijual di</Label>
      <Wrap>
        <Button compact alt selected={!near} onPress={() => set(false)}>
          Di daerah asal
        </Button>
        <Button compact alt selected={near} onPress={() => set(true)}>
          Terdekat
        </Button>
      </Wrap>
      {near && !a.coords && (
        <T>Izinkan lokasi di Profil untuk mengurutkan jarak.</T>
      )}
      {visiblePlaces.map((p) => (
        <Row
          key={p.id}
          name={clean(p.name)}
          caption={p.city}
          icon="map-marker-outline"
          onPress={() =>
            p.location
              ? n.navigate("Main", {
                  screen: "Jelajah",
                  params: { target: p, targetKey: Date.now() },
                })
              : n.push("Tempat", { id: p.id })
          }
        />
      ))}
      {!visiblePlaces.length && (
        <T>Belum ada tempat tercatat untuk hidangan ini.</T>
      )}
      {pinTarget && (
        <Button
          alt
          tone="map"
          icon="map-marker-outline"
          onPress={() => {
            n.navigate("Main", {
              screen: "Jelajah",
              params: { target: pinTarget, targetKey: new Date().getTime() },
            });
          }}
        >
          Lihat di peta
        </Button>
      )}
    </Frame>
  );
}
