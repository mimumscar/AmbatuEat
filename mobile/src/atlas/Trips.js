import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Share, View, useWindowDimensions } from "react-native";
import { MotionContent } from "./MotionContent";
import { AutomaticWalkingCalories } from "./PartnerNutrition";
import Svg, { Circle, Polyline, Path } from "react-native-svg";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect } from "@react-navigation/native";
import {
  Atlas,
  Banner,
  Button,
  Frame,
  Input,
  Label,
  LocationFilter,
  Panel,
  Row,
  T,
  Title,
  Wrap,
  clean,
  bold,
  c,
} from "./ui";
import { useAtlas } from "./store";
import { core } from "./service";
import MapPanel from "./MapPanel";
import demoTrails from "./trails-demo.json";
import { km } from "./data";
const enc = encodeURIComponent;
function stops(t) {
  return (t?.stops || []).map((s) => ({
    id: s.id,
    name: clean(s.place_name),
    city: t.area,
    location: { latitude: s.latitude, longitude: s.longitude },
  }));
}
function RoutePreview({ points }) {
  const coords = points
    .map((p) => p.location)
    .filter(
      (p) => Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude),
    );
  if (!coords.length)
    return (
      <T style={{ color: c.muted, backgroundColor: c.paper, padding: 9 }}>
        Koordinat belum tersedia
      </T>
    );
  const xs = coords.map(
    (p) => p.longitude * Math.cos((coords[0].latitude * Math.PI) / 180),
  );
  const ys = coords.map((p) => p.latitude);
  const mid = (a) => (Math.max(...a) + Math.min(...a)) / 2;
  const scale = Math.min(
    250 / (Math.max(...xs) - Math.min(...xs) || 0.000001),
    58 / (Math.max(...ys) - Math.min(...ys) || 0.000001),
  );
  const xy = coords.map((_, i) => [
    150 + (xs[i] - mid(xs)) * scale,
    43 - (ys[i] - mid(ys)) * scale,
  ]);
  return (
    <View
      pointerEvents="none"
      style={{
        height: 88,
        backgroundColor: "#E4EEE4",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 300 86">
        <Path
          d="M0 26h300 M0 70h300 M35 0l45 86 M155 0l35 86 M260 0l-35 86"
          stroke="#F9F8EA"
          strokeWidth={4}
        />
        <Polyline
          points={xy.map((pt) => pt.join(",")).join(" ")}
          fill="none"
          stroke={c.teal}
          strokeWidth={3}
        />
        {xy.map(([x, y], i) => (
          <Circle
            key={i}
            cx={x}
            cy={y}
            r={5}
            fill={i === 0 ? c.brick : c.violet}
            stroke="white"
            strokeWidth={2}
          />
        ))}
      </Svg>
    </View>
  );
}
function ViewMode({ expanded, onChange }) {
  return (
    <Wrap>
      <Button
        compact
        alt
        tone="map"
        icon="map-outline"
        selected={expanded}
        onPress={() => onChange(true)}
      >
        Fokus peta
      </Button>
      <Button
        compact
        alt
        tone="category"
        icon="format-list-bulleted"
        selected={!expanded}
        onPress={() => onChange(false)}
      >
        Detail perjalanan
      </Button>
    </Wrap>
  );
}
function JourneyMap({ points, expanded, focus, route = false, onPick, walkingPath }) {
  const { height } = useWindowDimensions();
  const center =
    points.find((p) => p.id === focus)?.location || points[0]?.location;
  if (!center)
    return <Banner text="Belum ada titik yang bisa ditampilkan di peta." />;
  return (
    <View
      style={{
        height: expanded
          ? Math.max(290, Math.min(500, Math.round(height * 0.52)))
          : 120,
        overflow: "hidden",
        borderRadius: 16,
      }}
    >
      <MapPanel
        points={points}
        center={center}
        route={route}
        walkingPath={walkingPath}
        focus={focus}
        onPick={onPick}
      />
    </View>
  );
}
function TrailMap({ trail, expanded }) {
  const pts = React.useMemo(() => stops(trail), [trail]);
  const [view, setView] = useState("stops");
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  async function showWalking() {
    if (busy) return;
    setView("walking");
    if (result) return;
    setBusy(true);
    setFeedback("");
    try {
      const response = await core("routes/walking", null, "POST", {
        points: pts.map((point) => point.location),
      });
      setResult(response.data);
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (!pts.length) return <Atlas />;
  return (
    <>
      {pts.length > 1 && (
        <Wrap>
          <Button compact alt tone="map" selected={view === "stops"} onPress={() => setView("stops")}>Garis antar titik</Button>
          <Button compact alt tone="map" icon="walk" selected={view === "walking"} onPress={showWalking}>Rute jalan kaki</Button>
        </Wrap>
      )}
      <JourneyMap route points={pts} expanded={expanded}
        walkingPath={view === "walking" ? result?.points || [] : undefined} />
      {view === "walking" && (
        busy ? <Banner busy text="Mencari rute jalan kaki…" /> :
          feedback ? <Banner text={feedback} action="Coba lagi" onPress={showWalking} /> :
            result && (
              <T>{(result.distance_m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} km · sekitar {Math.max(1, Math.round(result.duration_seconds / 60))} menit · Valhalla / OpenStreetMap</T>
            )
      )}
      <AutomaticWalkingCalories
        distanceMeters={trail.distance_m}
        durationSeconds={view === "walking" ? result?.duration_seconds : undefined}
      />
    </>
  );
}
function useRows(path) {
  const { account, request } = useAtlas();
  const [data, set] = useState(null),
    [err, error] = useState(""),
    [i, tick] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      set(null);
      error("");
      if (account && path)
        request(path)
          .then((r) => alive && set(r.data))
          .catch((e) => alive && error(e.message));
      return () => {
        alive = false;
      };
      // A successful visit or retry increments i to reload the versioned session.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [path, account, request, i]),
  );
  return { data, err, retry: () => tick((v) => v + 1) };
}
function FetchState({ res, children }) {
  return res.err ? (
    <Banner text={res.err} action="Coba lagi" onPress={res.retry} />
  ) : res.data === null ? (
    <Banner busy text="Memuat dari API…" />
  ) : (
    children
  );
}
const travelFilters = [
  ["all", "Semua"],
  ["new", "Belum dilewati"],
  ["active", "Sedang berjalan"],
  ["completed", "Sudah dilewati"],
  ["cancelled", "Dibatalkan"],
  ["notes", "Catatan"],
];

export function Trails({ navigation: n, route }) {
  const a = useAtlas();
  const [mode, chooseMode] = useState(null);
  const routeKey = route.params?.filterKey;
  const mine =
    mode?.key === routeKey ? mode?.mine === true : route.params?.mine === true;
  const choose = (value) => chooseMode({ key: routeKey, mine: value });
  const [statusesOpen, toggleStatuses] = useState(false);
  const [selections, setSelections] = useState({});
  const scope = mine ? "drafts" : "official";
  const selection = selections[scope];
  const [visibleCount, setVisibleCount] = useState(10);
  const filter =
    selection?.key === route.params?.filterKey
      ? selection?.filter || "all"
      : (mine === (route.params?.mine === true) && route.params?.filter) ||
        "all";
  const isDemo = __DEV__ && a.scenario === "Demo data";
  const apiTrails = useRows(isDemo ? null : "walking-trails?limit=100");
  const apiHistory = useRows(isDemo ? null : "journeys");
  const trails = isDemo ? { data: demoTrails } : apiTrails;
  const history = isDemo ? { data: [] } : apiHistory;
  const canRead = isDemo || !!a.account;
  const sessions = history.data || [];
  const areaMatches = (area) =>
    !a.prefs.areas.length || a.prefs.areas.includes(area);
  const sessionMatches = (j) =>
    j.area
      ? areaMatches(j.area)
      : !a.prefs.areas.length ||
        (trails.data || []).some(
          (t) => t.version_id === j.version_id && areaMatches(t.area),
        );
  const activeOrCompleted = sessions.filter(
    (j) => j.status === "active" || j.status === "completed",
  );
  const showNew = filter === "all" || filter === "new";
  const rows = (mine ? a.prefs.drafts : trails.data || []).filter(
    (t) =>
      areaMatches(t.area) &&
      (mine
        ? filter === "all" ||
          filter === (a.prefs.draftProgress[t.id]?.status || "new")
        : !activeOrCompleted.some((j) =>
            j.trail_id ? j.trail_id === t.id : j.version_id === t.version_id,
          )),
  );
  const matchingSessions =
    mine || filter === "new" || filter === "notes"
      ? []
      : sessions.filter(
          (j) => sessionMatches(j) && (filter === "all" || j.status === filter),
        );
  return (
    <Frame back={() => n.goBack()} title="Jalur kuliner">
      <LocationFilter
        areas={a.prefs.areas}
        onPress={() =>
          n.navigate("Daerah", {
            scope: "Jalur",
            trailAreas: [
              ...new Set(
                [
                  ...(trails.data || []).map((t) => t.area),
                  ...sessions.map((j) => j.area),
                  ...a.prefs.drafts.map((t) => t.area),
                ].filter(Boolean),
              ),
            ],
          })
        }
      />
      <Panel>
        <Wrap>
          <Button alt compact selected={!mine} onPress={() => choose(false)}>
            Resmi
          </Button>
          <Button alt compact selected={mine} onPress={() => choose(true)}>
            Buatanku
          </Button>
        </Wrap>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: statusesOpen }}
          accessibilityLabel="Filter status jalur"
          onPress={() => toggleStatuses((open) => !open)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            minHeight: 48,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: 9,
            backgroundColor: pressed ? c.tan : "#F3EBFA",
          })}
        >
          <Icon name="filter-variant" size={19} color={c.violet} />
          <T style={{ flex: 1, fontFamily: bold, color: c.violet }}>
            Status ·{" "}
            {travelFilters.find(([value]) => value === filter)?.[1] || "Semua"}
          </T>
          <Icon
            name={statusesOpen ? "chevron-up" : "chevron-down"}
            size={20}
            color={c.violet}
          />
        </Pressable>
        {statusesOpen && (
          <Wrap>
            {travelFilters.map(([value, label]) => (
              <Button
                key={value}
                alt
                compact
                tone="category"
                selected={filter === value}
                onPress={() => {
                  setSelections((previous) => ({
                    ...previous,
                    [scope]: { key: routeKey, filter: value },
                  }));
                  setVisibleCount(10);
                }}
              >
                {label}
              </Button>
            ))}
          </Wrap>
        )}
      </Panel>
      <MotionContent key={scope + "-" + filter}>
        {filter === "notes" ? (
          <TravelNotes mine={mine} />
        ) : (
          <>
            {!mine && !canRead && (
              <Banner
                text="Masuk untuk membuka jalur resmi dan riwayat perjalanan."
                action="Masuk"
                onPress={() => n.navigate("Login")}
              />
            )}
            {!mine && canRead && (
              <FetchState res={history}>
                {matchingSessions.slice(0, visibleCount).map((j) => (
                  <HistoryCard
                    key={j.id}
                    session={j}
                    onOpen={() => n.navigate("Sesi", { id: j.id })}
                  />
                ))}
                {matchingSessions.length > visibleCount && (
                  <Button alt onPress={() => setVisibleCount((v) => v + 10)}>
                    Tampilkan sesi lain
                  </Button>
                )}
                {!showNew && !matchingSessions.length && (
                  <T>Belum ada sesi untuk filter ini.</T>
                )}
              </FetchState>
            )}
            {(mine ||
              (showNew && canRead && (filter !== "new" || history.data))) && (
              <FetchState res={mine ? { data: rows } : trails}>
                {rows.map((t) => (
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityLabel={t.title}
                    onPress={() =>
                      n.navigate("DetailJalur", {
                        trail: t,
                        local: mine || isDemo,
                        demo: !mine && isDemo,
                      })
                    }
                    style={({ pressed }) => ({
                      padding: 12,
                      gap: 7,
                      borderWidth: 1,
                      borderColor: c.line,
                      borderRadius: 12,
                      backgroundColor: pressed ? c.tan : c.white,
                    })}
                  >
                    <RoutePreview points={stops(t)} />
                    <Label>
                      {mine
                        ? statusLabel[a.prefs.draftProgress[t.id]?.status] ||
                          "Belum dilewati"
                        : isDemo || t.is_demo
                          ? "Simulasi"
                          : history.data
                            ? "Belum dilewati"
                            : "Jalur resmi"}
                    </Label>
                    <Title small>{t.title}</Title>
                    <T>
                      {t.area} · {t.stops.length} persinggahan
                    </T>
                  </Pressable>
                ))}
                {!rows.length && (mine || !matchingSessions.length) && (
                  <T>Belum ada jalur untuk filter ini.</T>
                )}
              </FetchState>
            )}
          </>
        )}
      </MotionContent>
      <Button
        icon={filter === "notes" ? "notebook-outline" : "plus"}
        onPress={() =>
          n.navigate(
            filter === "notes" ? "Catatan" : "Editor",
            filter === "notes" ? { mine } : undefined,
          )
        }
      >
        {filter === "notes" ? "Catat kunjungan manual" : "Buat jalur pribadi"}
      </Button>
    </Frame>
  );
}
function placeStop(place) {
  return {
    id: String(place.id),
    place_name: clean(place.name),
    ...place.location,
  };
}
function hasCoordinates(stop) {
  return Number.isFinite(stop?.latitude) && Number.isFinite(stop?.longitude);
}
function newDraftId() {
  return "local-" + Date.now();
}

export function Editor({ navigation: n, route }) {
  const a = useAtlas();
  const official = route.params?.official === true;
  const draftId = route.params?.draftId;
  const draft = a.prefs.drafts.find((item) => item.id === draftId);
  const catalog = a.list;
  const initial = catalog.find(
    (p) => String(p.id) === String(route.params?.initial),
  );
  const [name, title] = useState(draft?.title || "");
  const [city, setCity] = useState(draft?.area || initial?.city || "");
  const [selected, setSelected] = useState(
    () =>
      draft?.stops ||
      (initial && hasCoordinates(initial.location) ? [placeStop(initial)] : []),
  );
  const [query, search] = useState("");
  const [pickerCity, filterCity] = useState("");
  const [removed, setRemoved] = useState(null);
  const [manual, setManual] = useState(false);
  const [point, setPoint] = useState({ name: "", latitude: "", longitude: "" });
  const [busy, setBusy] = useState(false);
  const [err, error] = useState("");
  const area = city.trim();
  const availableCities = [...new Set(catalog
    .filter((place) => place.city && hasCoordinates(place.location))
    .map((place) => place.city))]
    .sort((left, right) => left.localeCompare(right, "id"));
  const options = catalog.filter(
    (p) =>
      hasCoordinates(p.location) &&
      p.city &&
      !selected.some((stop) => stop.id === String(p.id)) &&
      (selected.length
        ? p.city.toLowerCase() === area.toLowerCase()
        : !pickerCity || p.city === pickerCity) &&
      [p.name, p.city]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function add(stop, areaName) {
    if (
      selected.some(
        (p) =>
          p.id === stop.id ||
          (p.latitude === stop.latitude && p.longitude === stop.longitude),
      )
    ) {
      error("Titik dengan koordinat tersebut sudah ada.");
      return false;
    }
    setCity(areaName);
    setSelected((items) =>
      items.some((p) => p.id === stop.id) ? items : [...items, stop],
    );
    error("");
    return true;
  }
  function addManual() {
    const parse = (value) =>
      value.trim() ? Number(value.trim().replace(",", ".")) : NaN;
    const latitude = parse(point.latitude);
    const longitude = parse(point.longitude);
    if (
      !point.name.trim() ||
      !area ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      error(
        "Isi nama tempat, kota, lintang −90 sampai 90, dan bujur −180 sampai 180.",
      );
      return;
    }
    if (
      add(
        {
          id: "manual-" + latitude + ":" + longitude,
          place_name: point.name.trim(),
          latitude,
          longitude,
        },
        area,
      )
    ) {
      setPoint({ name: "", latitude: "", longitude: "" });
      setManual(false);
    }
  }
  function move(index) {
    setSelected((items) => {
      const next = [...items];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }
  async function save() {
    if (busy) return;
    if (official && a.account?.role !== "admin") {
      error("Masuk dengan akun admin untuk menerbitkan jalur.");
      return;
    }
    if (
      name.trim().length < 3 ||
      selected.length < 2 ||
      !area ||
      !selected.every(hasCoordinates)
    ) {
      error("Isi nama jalur dan tambahkan minimal dua titik dalam satu kota.");
      return;
    }
    setBusy(true);
    error("");
    const trail = {
      id: draft?.id || newDraftId(),
      title: name.trim(),
      area,
      version_id: draft?.version_id || "Lokal 1",
      stops: selected,
      distance_m: Math.round(
        selected
          .slice(1)
          .reduce((sum, stop, index) => sum + km(selected[index], stop), 0) *
          1000,
      ),
    };
    try {
      if (official) {
        const { data } = await a.request("admin/trails?publish_now=true", "POST", {
          title: trail.title,
          area,
          distance_m: Math.max(1, trail.distance_m),
          stops: selected.map(({ id, place_name, latitude, longitude }) => ({
            id, place_name, latitude, longitude,
          })),
        });
        n.replace("DetailJalur", { trail: data });
        return;
      }
      await a.edit((prefs) => ({
        drafts: [trail, ...prefs.drafts.filter((item) => item.id !== trail.id)],
      }));
      if (draft) n.popTo("DetailJalur", { trail, local: true });
      else n.replace("DetailJalur", { trail, local: true });
    } catch (failure) {
      error(official ? failure.message : "Jalur belum bisa disimpan di perangkat. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame
      back={() => n.goBack()}
      title={official ? "Susun jalur resmi" : draft ? "Edit jalur pribadi" : "Susun jalur"}
      footer={
        <Button
          onPress={save}
          disabled={busy || !a.ready || (official && a.account?.role !== "admin")}
          icon="content-save-outline"
        >
          {official ? "Terbitkan jalur resmi" : "Simpan jalur pribadi"}
        </Button>
      }
    >
      {official && <T>Jalur yang diterbitkan akan muncul di daftar jalur resmi. Jarak dihitung dari koordinat persinggahan.</T>}
      <Input
        label="Nama jalur"
        maxLength={150}
        value={name}
        onChangeText={title}
      />
      <Label>{"Urutan persinggahan · " + selected.length}</Label>
      {selected.length ? (
        selected.map((stop, index) => (
          <Panel key={stop.id}>
            <Row name={index + 1 + ". " + clean(stop.place_name)} caption={area} />
            <Wrap>
              {index > 0 && (
                <Button compact alt icon="arrow-up" onPress={() => move(index)}>
                  Naik satu
                </Button>
              )}
              <Button
                compact
                alt
                tone="danger"
                icon="close"
                onPress={() => {
                  setRemoved({ stop, index, area });
                  setSelected((items) => items.filter((item) => item.id !== stop.id));
                }}
              >
                Hapus
              </Button>
            </Wrap>
          </Panel>
        ))
      ) : (
        <T>Pilih minimal dua tempat dalam satu kota.</T>
      )}
      {removed && (!selected.length || area === removed.area) &&
        !selected.some((stop) => stop.id === removed.stop.id) && (
          <Banner
            text={clean(removed.stop.place_name) + " dihapus dari draf."}
            action="Urungkan"
            onPress={() => {
              setCity(removed.area);
              setSelected((items) => [
                ...items.slice(0, removed.index), removed.stop, ...items.slice(removed.index),
              ]);
              setRemoved(null);
            }}
          />
      )}
      <Panel>
        <Label>
          {area && selected.length
            ? "Tambah tempat di " + area
            : "Tambah tempat"}
        </Label>
        <Input
          label="Cari nama tempat atau kota"
          value={query}
          onChangeText={search}
        />
        {!selected.length && availableCities.length > 1 && (
          <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
            {["", ...availableCities].map((option) => (
              <Button
                key={option || "@all"}
                compact
                alt
                selected={pickerCity === option}
                onPress={() => filterCity(option)}
              >
                {option || "Semua kota"}
              </Button>
            ))}
          </ScrollView>
        )}
        {options.slice(0, 12).map((place) => (
          <Row
            key={place.id}
            name={clean(place.name)}
            caption={place.city + " · Ketuk untuk menambah"}
            icon="plus-circle-outline"
            onPress={() => add(placeStop(place), place.city)}
          />
        ))}
        {!options.length && (
          a.loading ? (
            <Banner busy text="Memuat tempat dari Jelajah…" />
          ) : a.catalogError ? (
            <Banner text={a.catalogError} action="Coba lagi" onPress={a.reload} />
          ) : (
            <T>Belum ada tempat yang cocok. Kamu bisa menambah titik sendiri.</T>
          )
        )}
        <Button
          alt
          tone="map"
          icon="map-marker-plus-outline"
          onPress={() => setManual((value) => !value)}
        >
          {manual ? "Tutup titik manual" : "Tambah titik sendiri"}
        </Button>
        {manual && (
          <>
            {!selected.length && (
              <Input
                label="Kota"
                value={city}
                onChangeText={setCity}
                maxLength={100}
              />
            )}
            <Input
              label="Nama tempat"
              value={point.name}
              onChangeText={(value) => setPoint((p) => ({ ...p, name: value }))}
              maxLength={150}
            />
            <Input
              label="Lintang"
              value={point.latitude}
              onChangeText={(value) =>
                setPoint((p) => ({ ...p, latitude: value }))
              }
              placeholder="−7.795"
            />
            <Input
              label="Bujur"
              value={point.longitude}
              onChangeText={(value) =>
                setPoint((p) => ({ ...p, longitude: value }))
              }
              placeholder="110.365"
            />
            <Button alt tone="map" icon="plus" onPress={addManual}>
              Tambahkan titik
            </Button>
          </>
        )}
      </Panel>
      {!!err && <Banner text={err} />}
    </Frame>
  );
}
export function DetailTrail({ navigation: n, route }) {
  const a = useAtlas();
  const { trail: t, local, demo } = route.params;
  const [expanded, setExpanded] = useState(route.params.expanded ?? true);
  const [err, error] = useState(""),
    [busy, wait] = useState(false);
  const privateTrail = local && !demo;
  const progress = privateTrail ? a.prefs.draftProgress[t.id] : undefined;
  const active = progress?.status === "active";
  const visited = progress?.visits || [];
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function deleteDraft() {
    if (busy || !a.ready) return;
    wait(true);
    error("");
    try {
      await a.edit((prefs) => {
        const draftProgress = { ...prefs.draftProgress };
        delete draftProgress[t.id];
        return {
          drafts: prefs.drafts.filter((item) => item.id !== t.id),
          draftProgress,
        };
      });
      n.goBack();
    } catch {
      error("Jalur belum terhapus. Coba lagi.");
    } finally {
      wait(false);
    }
  }

  async function changeProgress(transform) {
    if (busy || !a.ready) return;
    wait(true);
    error("");
    try {
      await a.edit((prefs) => {
        const previous = prefs.draftProgress[t.id];
        return {
          draftProgress: {
            ...prefs.draftProgress,
            [t.id]: transform(previous),
          },
        };
      });
    } catch {
      error("Progres belum tersimpan. Coba lagi.");
    } finally {
      wait(false);
    }
  }
  async function start() {
    if (busy) return;
    wait(true);
    error("");
    try {
      const r = await a.request("journeys", "POST", {
        version_id: t.version_id,
      });
      n.replace("Sesi", { id: r.data.id });
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Frame back={() => n.goBack()} kicker={t.area} title={t.title}>
      <ViewMode expanded={expanded} onChange={setExpanded} />
      <TrailMap trail={t} expanded={expanded} />
      <Label>
        {demo
          ? "Jalur simulasi"
          : local
            ? "Tersimpan di perangkat"
            : "Jalur resmi · " +
              (t.route_quality === "unverified"
                ? "belum terverifikasi"
                : "diterbitkan")}
      </Label>
      <T>
        {t.stops.length} persinggahan
        {t.distance_m
          ? " · " +
            (t.distance_m / 1000).toLocaleString("id-ID") +
            (local || t.route_quality === "unverified"
              ? " km perkiraan"
              : " km")
          : ""}
      </T>
      {privateTrail && (
        <Label>{statusLabel[progress?.status] || "Belum dilewati"}</Label>
      )}
      {t.stops.map((stop, index) => (
        <View key={stop.id}>
          <Row
            name={clean(stop.place_name)}
            caption={
              "Persinggahan " +
              (index + 1) +
              (visited.includes(stop.id) ? " · Sudah dikunjungi" : "")
            }
            icon={
              visited.includes(stop.id)
                ? "check-circle-outline"
                : "map-marker-outline"
            }
          />
          {active && !visited.includes(stop.id) && (
            <Button
              alt
              compact
              tone="map"
              disabled={busy}
              onPress={() =>
                changeProgress((previous) => ({
                  ...previous,
                  visits: [...new Set([...previous.visits, stop.id])],
                }))
              }
            >
              Tandai dikunjungi
            </Button>
          )}
        </View>
      ))}
      {!local && (
        <T>Versi {t.version_id}. Sesi mengikuti versi saat dimulai.</T>
      )}
      {privateTrail &&
        (active ? (
          <>
            <Button
              disabled={
                busy || !t.stops.every((stop) => visited.includes(stop.id))
              }
              onPress={() =>
                changeProgress((previous) => ({
                  ...previous,
                  status: "completed",
                }))
              }
            >
              Selesaikan jalur
            </Button>
            {!t.stops.every((stop) => visited.includes(stop.id)) && (
              <T>Tandai semua persinggahan untuk menyelesaikan jalur.</T>
            )}
            {confirmCancel ? (
              <Wrap>
                <Button compact alt onPress={() => setConfirmCancel(false)}>
                  Lanjutkan jalur
                </Button>
                <Button
                  compact
                  tone="danger"
                  disabled={busy}
                  onPress={() => {
                    setConfirmCancel(false);
                    changeProgress((previous) => ({
                      ...previous,
                      status: "cancelled",
                    }));
                  }}
                >
                  Ya, batalkan
                </Button>
              </Wrap>
            ) : (
              <Button alt tone="danger" onPress={() => setConfirmCancel(true)}>
                Batalkan jalur
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              disabled={busy || !a.ready}
              onPress={() =>
                changeProgress(() => ({ status: "active", visits: [] }))
              }
            >
              {progress ? "Mulai ulang jalur" : "Mulai jalur pribadi"}
            </Button>
            <Button
              alt
              tone="category"
              icon="map-marker-plus-outline"
              onPress={() => n.navigate("Editor", { draftId: t.id })}
            >
              Edit atau tambah tempat
            </Button>
            {confirmDelete ? (
              <Panel>
                <T>Hapus jalur ini beserta progresnya dari perangkat?</T>
                <Wrap>
                  <Button compact alt disabled={busy} onPress={() => setConfirmDelete(false)}>Batal</Button>
                  <Button compact tone="danger" disabled={busy || !a.ready} onPress={deleteDraft}>Ya, hapus jalur</Button>
                </Wrap>
              </Panel>
            ) : (
              <Button alt tone="danger" disabled={busy} onPress={() => setConfirmDelete(true)}>Hapus jalur pribadi</Button>
            )}
          </>
        ))}
      {!!err && <Banner text={err} />}
      <Button
        disabled={busy}
        onPress={
          local
            ? () =>
                n.navigate("Catatan", {
                  name: clean(t.stops[0]?.place_name),
                  mine: privateTrail,
                })
            : start
        }
      >
        {local
          ? "Catat kunjungan manual"
          : busy
            ? "Memulai…"
            : "Mulai sesi kunjungan"}
      </Button>
    </Frame>
  );
}
export function Session({ navigation: n, route }) {
  const a = useAtlas();
  const id = route.params.id;
  const path = "journeys/" + enc(id);
  const res = useRows(path);
  const [busy, wait] = useState(false),
    [err, error] = useState(""),
    [confirm, setConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  async function action(kind, stop) {
    if (busy) return;
    wait(true);
    error("");
    try {
      if (kind === "visit") {
        await a.request(path + "/visits/" + enc(stop), "PUT");
        res.retry();
      } else {
        await a.request(path, "PATCH", { status: kind });
        res.retry();
      }
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  const j = res.data,
    t = j?.trail_version,
    visits = j?.visits || [],
    next = t?.stops.find((s) => !visits.some((v) => v.stop_id === s.id));
  const active = j?.status === "active";
  return (
    <Frame
      back={() => n.goBack()}
      kicker={j && !active ? "Ringkasan sesi" : "Sesi berjalan"}
      title={t?.title}
    >
      {!a.account ? (
        <Button onPress={() => n.navigate("Login")}>Masuk kembali</Button>
      ) : (
        <FetchState res={res}>
          {j && (
            <>
              <ViewMode expanded={expanded} onChange={setExpanded} />
              <TrailMap trail={t} expanded={expanded} />
              <T>
                {visits.length} dari {t.stops.length} titik dikunjungi · Versi{" "}
                {t.version_id}
              </T>
              {active ? (
                <>
                  {next ? (
                    <>
                      <Label>Berikutnya</Label>
                      <Title small>{clean(next.place_name)}</Title>
                      <Button
                        disabled={busy}
                        onPress={() => action("visit", next.id)}
                      >
                        Tandai sudah dikunjungi
                      </Button>
                    </>
                  ) : (
                    <Button disabled={busy} onPress={() => action("completed")}>
                      Selesaikan sesi
                    </Button>
                  )}
                  {confirm ? (
                    <Banner
                      text="Akhiri sesi ini sebagai dibatalkan?"
                      action="Ya, akhiri sesi"
                      onPress={() => action("cancelled")}
                    />
                  ) : null}
                  <Button
                    alt
                    tone="danger"
                    disabled={busy}
                    onPress={() => setConfirm(!confirm)}
                  >
                    {confirm ? "Lanjutkan perjalanan" : "Batalkan sesi"}
                  </Button>
                </>
              ) : (
                <>
                  <T>
                    {j.status === "completed"
                      ? "Semua persinggahan telah tercatat."
                      : "Sesi dibatalkan."}
                  </T>
                  <Button
                    onPress={() =>
                      n.popTo("Jalur", { filter: j.status === "cancelled" ? "cancelled" : "completed", filterKey: Date.now() })
                    }
                  >
                    Lihat riwayat
                  </Button>
                  <Button
                    alt
                    onPress={() =>
                      Share.share({
                        message:
                          t.title + " · " + visits.length + " persinggahan",
                      })
                    }
                  >
                    Bagikan ringkasan
                  </Button>
                </>
              )}
            </>
          )}
        </FetchState>
      )}
      {!!err && <Banner text={err} />}
    </Frame>
  );
}
const statusLabel = {
  active: "Sedang berjalan",
  completed: "Sudah dilewati",
  cancelled: "Dibatalkan",
};
function sessionDuration(session) {
  if (!Number.isFinite(session.finished) || !Number.isFinite(session.started))
    return "Sedang berjalan";
  const seconds = Math.max(0, Math.round(session.finished - session.started));
  if (seconds < 60) return seconds.toLocaleString("id-ID") + " dtk";
  const minutes = Math.floor(seconds / 60);
  return minutes < 60
    ? minutes + " mnt"
    : Math.floor(minutes / 60) + " jam " + (minutes % 60) + " mnt";
}
function HistoryCard({ session, onOpen }) {
  const res = useRows(
    session.trail_version ? null : "journeys/" + enc(session.id),
  );
  const details = session.trail_version || res.data?.trail_version;
  const distance = details?.distance_m;
  const name =
    details?.title ||
    (res.err ? "Detail jalur belum termuat" : "Memuat nama jalur…");
  return (
    <View
      style={{
        overflow: "hidden",
        borderRadius: 18,
        backgroundColor: c.violet,
        borderWidth: 1,
        borderColor: "#7C68A5",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        onPress={onOpen}
        style={({ pressed }) => ({
          padding: 17,
          gap: 14,
          opacity: pressed ? 0.84 : 1,
        })}
      >
        {details && <RoutePreview points={stops(details)} />}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <T style={{ color: c.mint, fontSize: 12, fontFamily: bold }}>
              {[details?.area, statusLabel[session.status]]
                .filter(Boolean)
                .join(" · ")}
            </T>
            <Title small inverse>
              {name}
            </Title>
          </View>
          <Icon name="arrow-top-right" size={22} color={c.mint} />
        </View>
        <View
          style={{
            backgroundColor: "#E1F4E8",
            borderRadius: 12,
            padding: 12,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <View style={{ flexGrow: 1 }}>
            <T style={{ color: "#295046", fontSize: 12 }}>Jarak jalur</T>
            <T style={{ fontFamily: bold }}>
              {Number.isFinite(distance)
                ? (distance / 1000).toLocaleString("id-ID") + " km"
                : "Belum tersedia"}
            </T>
          </View>
          <View style={{ flexGrow: 1 }}>
            <T style={{ color: "#295046", fontSize: 12 }}>Durasi sesi</T>
            <T style={{ fontFamily: bold }}>{sessionDuration(session)}</T>
          </View>
        </View>
      </Pressable>
      {!!res.err && (
        <Button alt tone="category" onPress={res.retry}>
          Muat ulang kartu
        </Button>
      )}
    </View>
  );
}
function TravelNotes({ mine }) {
  const a = useAtlas();
  const notes = a.prefs.notes.filter((note) => !!note.mine === mine);
  const [openNote, setOpenNote] = useState(null);
  return (
    <>
      {notes.length ? (
        notes.map((v) => {
          const place = a.list.find((p) => p.id === v.placeId);
          return (
            <Pressable
              key={v.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: openNote === v.id }}
              onPress={() => setOpenNote(openNote === v.id ? null : v.id)}
              style={{
                padding: 12,
                gap: 7,
                backgroundColor: c.white,
                borderColor: c.line,
                borderWidth: 1,
                borderRadius: 12,
              }}
            >
              <RoutePreview points={place ? [place] : []} />
              <Title small>{v.name}</Title>
              <T>{v.date}</T>
              {openNote === v.id && (
                <T>{v.note || "Belum ada catatan tambahan."}</T>
              )}
            </Pressable>
          );
        })
      ) : (
        <T>Belum ada catatan tempat.</T>
      )}
    </>
  );
}
export function Note({ navigation: n, route }) {
  const a = useAtlas();
  const [name, set] = useState(route.params?.name || ""),
    [note, text] = useState(""),
    [date, day] = useState(new Date().toLocaleDateString("sv-SE")),
    [err, error] = useState("");
  async function save() {
    const stamp = new Date(date + "T12:00:00Z");
    if (
      !name.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(+stamp) ||
      stamp.toISOString().slice(0, 10) !== date
    ) {
      error("Isi tempat dan tanggal yang valid (YYYY-MM-DD).");
      return;
    }
    await a.edit((v) => ({
      notes: [
        {
          id: Date.now().toString(),
          name: name.trim(),
          placeId: a.list.find((p) => clean(p.name) === name.trim())?.id,
          date,
          mine: route.params?.mine === true,
          note: note.trim(),
        },
        ...v.notes,
      ],
    }));
    n.popTo("Jalur", {
      filter: "notes",
      filterKey: Date.now(),
      mine: route.params?.mine === true,
    });
  }
  return (
    <Frame back={() => n.goBack()} title="Catat kunjungan.">
      <Input
        label="Nama tempat"
        value={name}
        onChangeText={set}
        maxLength={150}
      />
      {a.list
        .filter((p) => clean(p.name).toLowerCase().includes(name.toLowerCase()))
        .slice(0, 4)
        .map((p) => (
          <Row
            key={p.id}
            name={clean(p.name)}
            onPress={() => set(clean(p.name))}
          />
        ))}
      <Input label="Tanggal (YYYY-MM-DD)" value={date} onChangeText={day} />
      <Input
        label="Catatan (opsional)"
        value={note}
        onChangeText={text}
        maxLength={1000}
      />
      {!!err && <Banner text={err} />}
      <Button onPress={save}>Simpan catatan</Button>
    </Frame>
  );
}
