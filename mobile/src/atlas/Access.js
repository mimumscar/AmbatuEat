import React, { useState } from "react";
import { Switch, View, Linking, Pressable, useWindowDimensions } from "react-native";
import * as Location from "expo-location";
import {
  Banner,
  Button,
  Frame,
  Input,
  Label,
  PhotoFeature,
  Row,
  T,
  Wrap,
  c,
  clean,
  gudegCover,
  photos,
} from "./ui";
import { useAtlas } from "./store";
import { core } from "./service";
import credits from "../../assets/atlas/credits.json";
const introduction = [
  {
    image: gudegCover,
    place: "Gudeg · Yogyakarta",
    title: "Cari rasa,\ntemukan jalannya.",
    description:
      "Temukan tempat makan, kenali hidangan khas, dan susuri jalur kuliner.",
    tab: "Jelajah",
  },
  {
    image: photos.Pempek,
    place: "Pempek · Palembang",
    title: "Kenali cerita\ndi balik rasa.",
    description: "Buka katalog untuk mengenal hidangan dan daerah asalnya.",
    tab: "Katalog",
  },
  {
    image: photos.Bakmi,
    place: "Bakmi · Jawa",
    title: "Satu jalur,\nbanyak singgah.",
    description:
      "Pilih jalur dan catat setiap persinggahan dalam riwayat perjalanan.",
    tab: "Jalur",
  },
];
export function Welcome({ navigation: n }) {
  const [page, select] = useState(0);
  const { height, fontScale } = useWindowDimensions();
  const intro = introduction[page];
  return (
    <Frame brand>
      <PhotoFeature
        source={intro.image}
        subtitle={intro.place}
        title={intro.title}
        height={Math.max(225, Math.min(350, Math.round(height * 0.39)))}
      />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "flex-end",
          marginVertical: -15,
        }}
      >
        {introduction.map(({ tab }, index) => (
          <Pressable
            key={tab}
            accessibilityRole="button"
            accessibilityLabel={"Pengenalan " + tab}
            accessibilityState={{ selected: index === page }}
            onPress={() => select(index)}
            style={{
              minHeight: 48,
              minWidth: 48,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <View
              style={{
                height: 5,
                width: index === page ? 24 : 8,
                borderRadius: 4,
                backgroundColor: index === page ? c.brick : "#B6A48F",
              }}
            />
          </Pressable>
        ))}
      </View>
      <T>{intro.description}</T>
      <Button
        icon="compass-outline"
        onPress={() => {
          if (intro.tab === "Jalur") {
            n.reset({ index: 1, routes: [{ name: "Main" }, { name: "Jalur" }] });
          } else {
            n.replace("Main", { screen: intro.tab });
          }
        }}
      >
        Lanjut sebagai tamu
      </Button>
      <View style={{ flexDirection: fontScale >= 1.4 ? "column" : "row", gap: 9 }}>
        <View style={{ flex: 1 }}>
          <Button alt onPress={() => n.navigate("Login")}>
            Masuk
          </Button>
        </View>
        <View style={{ flex: 1 }}>
          <Button alt onPress={() => n.navigate("Daftar")}>
            Daftar akun
          </Button>
        </View>
      </View>
    </Frame>
  );
}
export function Auth({ route, navigation: n }) {
  const signup = route.name === "Daftar";
  const a = useAtlas();
  const [name, setName] = useState(""),
    [pw, setPw] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    const username = name.trim();
    if (!username || !pw) {
      setError("Isi nama pengguna dan kata sandi.");
      return;
    }
    if (signup && (!/^[\w.-]{3,60}$/.test(username) || pw.length < 12)) {
      setError(
        "Pakai nama pengguna 3–60 karakter (huruf, angka, titik, garis atau _) dan kata sandi minimal 12 karakter.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (signup)
        await core("auth/register", null, "POST", { username, password: pw });
      const r = await core("auth/login", null, "POST", {
        username,
        password: pw,
      });
      a.setExpiry("");
      a.setAccount({ username, token: r.access_token, role: r.role });
      setPw("");
      n.reset({ index: 0, routes: [{ name: signup ? "Izin" : "Main" }] });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Frame
      back={() => n.goBack()}
      kicker="Akun AmbatuEat"
      title={signup ? "Buat akun" : "Masuk"}
    >
      <T>
        {signup
          ? "Gunakan kata sandi minimal 12 karakter."
          : "Masuk untuk memulai jalur dan membuka riwayat kunjunganmu."}
      </T>
      <Input
        label="Nama pengguna"
        autoCapitalize="none"
        autoComplete="username"
        maxLength={60}
        value={name}
        onChangeText={setName}
      />
      <Input
        label="Kata sandi"
        secureTextEntry
        autoComplete={signup ? "new-password" : "current-password"}
        maxLength={128}
        value={pw}
        onChangeText={setPw}
        onSubmitEditing={submit}
      />
      {!!error && <Banner text={error} />}
      <Button disabled={busy} onPress={submit}>
        {busy
          ? "Memproses…"
          : signup
            ? "Daftar dan lanjut"
            : "Masuk ke aplikasi"}
      </Button>
      <Button alt onPress={() => n.navigate(signup ? "Login" : "Daftar")}>
        {signup ? "Sudah punya akun" : "Buat akun"}
      </Button>
    </Frame>
  );
}
export async function locate(a) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    a.setCoords(null);
    await a.edit(() => ({ permission: false }));
    throw new Error(
      permission.canAskAgain
        ? "Izinkan lokasi atau pilih daerah secara manual."
        : "Aktifkan izin lokasi di pengaturan perangkat, atau pilih daerah secara manual.",
    );
  }
  await a.edit(() => ({ permission: true }));
  if (!(await Location.hasServicesEnabledAsync()))
    throw new Error("Aktifkan layanan lokasi di perangkat, lalu coba lagi.");
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  a.setCoords({ latitude: coords.latitude, longitude: coords.longitude });
  return coords;
}
export function Consent({ navigation: n, route }) {
  const a = useAtlas();
  const [err, set] = useState(""),
    [busy, wait] = useState(false);
  async function toggle(v) {
    set("");
    wait(true);
    try {
      if (v) await locate(a);
      else {
        a.setCoords(null);
        await a.edit(() => ({ permission: false }));
      }
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Frame
      kicker="Privasi"
      title="Izin penggunaan data"
      back={n.canGoBack() ? () => n.goBack() : null}
    >
      <T>
        Saat izin aktif, posisi kamu ditandai dengan titik biru di peta Jelajah.
        Kamu bisa mengubah pilihan ini di Profil.
      </T>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <T>Lokasi perangkat</T>
        <Switch
          accessibilityLabel="Izinkan lokasi"
          disabled={busy || !a.ready}
          value={a.prefs.permission}
          onValueChange={toggle}
        />
      </View>
      {!!err && <Banner text={err} />}
      <Button
        disabled={busy || !a.ready}
        onPress={async () => {
          await a.edit(() => ({ consented: true }));
          if (route.params?.settings) n.goBack();
          else n.replace("Main");
        }}
      >
        Simpan pilihan
      </Button>
    </Frame>
  );
}
export function Profile({ navigation: n }) {
  const a = useAtlas();
  const [err, setErr] = useState("");
  const [weightInput, setWeightInput] = useState(null);
  const [weightMessage, setWeightMessage] = useState("");
  async function saveWeight() {
    const input = weightInput?.trim() ?? "";
    const weightKg = Number(input.replace(",", "."));
    if (!/^[0-9]+([.,][0-9]+)?$/.test(input) || weightKg <= 0 || weightKg > 500) {
      setWeightMessage("Masukkan berat badan lebih dari 0 hingga 500 kg.");
      return;
    }
    try {
      await a.edit(() => ({ weightKg }));
      setWeightInput(null);
      setWeightMessage("Berat badan disimpan.");
    } catch {
      setWeightMessage("Berat badan belum tersimpan. Coba lagi.");
    }
  }
  async function logout() {
    try {
      if (a.account) await a.request("auth/logout", "POST");
      a.setAccount(null);
      n.getParent().reset({ index: 0, routes: [{ name: "Welcome" }] });
    } catch (e) {
      setErr(e.message);
    }
  }
  return (
    <Frame
      brand
      title={a.account?.username || "Profil tamu"}
    >
      {!!a.expiry && <Banner text={a.expiry} />}
      {a.account?.role === "admin" && (
        <Row name="Kelola AmbatuEat" caption="Tempat makan, hidangan, dan jalur resmi" icon="pencil-outline" onPress={() => n.navigate("Kelola")} />
      )}
      <Label>Privasi</Label>
      <Row
        name="Izin penggunaan data"
        caption={
          a.prefs.permission ? "Lokasi diizinkan" : "Lokasi belum diizinkan"
        }
        onPress={() => n.navigate("Izin", { settings: true })}
      />
      <Label>Estimasi kalori jalan kaki</Label>
      <Input
        label="Berat badan (kg)"
        value={weightInput ?? String(a.prefs.weightKg ?? "").replace(".", ",")}
        onChangeText={(value) => { setWeightInput(value); setWeightMessage(""); }}
        keyboardType="decimal-pad"
        maxLength={7}
      />
      <Button alt disabled={!a.ready || weightInput == null} onPress={saveWeight}>Simpan berat badan</Button>
      {!!weightMessage && <T accessibilityLiveRegion="polite">{weightMessage}</T>}
      <Label>Tempat tersimpan</Label>
      {a.list
        .filter((p) => a.prefs.saved.includes(p.id))
        .map((p) => (
          <Row
            key={p.id}
            name={clean(p.name)}
            onPress={() => n.navigate("Tempat", { id: p.id })}
          />
        ))}
      {!a.prefs.saved.length && <T>Simpan tempat dari halaman detailnya.</T>}
      <Button alt onPress={() => n.navigate("Kredit")}>
        Sumber foto dan peta
      </Button>
      {a.account ? (
        <Button alt onPress={logout}>
          Keluar
        </Button>
      ) : (
        <Button onPress={() => n.navigate("Login")}>Masuk</Button>
      )}
      {!!err && <Banner text={err} />}
      {__DEV__ && process.env.EXPO_PUBLIC_SHOW_UI_TESTS === "true" && (
        <>
          <Label>Pengujian tampilan</Label>
          <Wrap>
            {[
              "API",
              "Demo data",
              "Worst case",
              "Empty",
              "One",
              "1,000 rows",
            ].map((v) => (
              <Button
                key={v}
                compact
                alt
                selected={a.scenario === v}
                onPress={() => a.setScenario(v)}
              >
                {v}
              </Button>
            ))}
          </Wrap>
        </>
      )}
    </Frame>
  );
}
export function Credits({ navigation: n }) {
  return (
    <Frame back={() => n.goBack()} title="Sumber gambar">
      <T>
        Ilustrasi kepulauan memakai garis pantai Natural Earth (domain publik).
        Foto makanan tambahan merupakan ilustrasi buatan AI. Foto berlisensi
        tercantum di bawah.
      </T>
      {credits.map((s) => (
        <Row
          key={s.dish}
          name={s.title.replaceAll("_", " ")}
          caption={s.author + " · " + s.license}
          onPress={() => Linking.openURL(s.url)}
        />
      ))}
    </Frame>
  );
}
