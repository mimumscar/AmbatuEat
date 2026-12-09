import React, { useState } from "react";
import { Image } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { useAtlas } from "./store";
import { Banner, Button, Frame, Hero, Input, Row, T, Wrap } from "./ui";

const groups = ["Makanan berat", "Jajanan", "Minuman", "Manis"];
const placeFields = [
  ["name", "Nama tempat"], ["city", "Kota"], ["address", "Alamat"],
  ["latitude", "Lintang"], ["longitude", "Bujur"],
  ["food_name", "Nama hidangan di menu"], ["price", "Harga per porsi (Rp)"],
];
const dishFields = [
  ["name", "Nama hidangan"], ["region", "Daerah asal"],
  ["story", "Cerita hidangan"],
];

export default function Manage({ navigation, route }) {
  const a = useAtlas();
  const kind = route.params?.kind;
  const dish = route.params?.dish;
  const isPlace = kind === "restaurant";
  const deleting = kind === "delete";
  const [values, setValues] = useState(() => dish || {});
  const [group, setGroup] = useState(dish?.group || groups[0]);
  const [photo, setPhoto] = useState(null);
  const [picking, setPicking] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  async function pickPhoto() {
    if (picking || busy) return;
    setPicking(true);
    setFeedback("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] });
      if (result.canceled) return;
      const asset = result.assets[0];
      const edge = asset.width >= asset.height ? "width" : "height";
      for (const size of [800, 480, 320]) {
        const resize = Math.min(size, Math.max(asset.width, asset.height));
        const prepared = await manipulateAsync(
          asset.uri, [{ resize: { [edge]: resize } }],
          { compress: size === 800 ? 0.72 : 0.6, format: SaveFormat.JPEG, base64: true },
        );
        if (prepared.base64 && prepared.base64.length <= 105000) {
          setPhoto(prepared);
          return;
        }
      }
      setFeedback("Foto masih terlalu besar. Pilih foto lain.");
    } catch {
      setFeedback("Foto tidak bisa dibuka. Pilih foto lain.");
    } finally {
      setPicking(false);
    }
  }

  async function remove() {
    if (busy || !dish?.id) return;
    setBusy(true);
    setFeedback("");
    try {
      await a.request("admin/regional-foods/" + encodeURIComponent(dish.id), "DELETE");
      a.reload();
      navigation.goBack();
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy) return;
    const fields = isPlace ? placeFields : dishFields;
    const body = Object.fromEntries(fields.map(([key]) => [key, (values[key] || "").trim()]));
    if (Object.values(body).some((value) => !value)) {
      setFeedback("Lengkapi semua kolom sebelum menyimpan.");
      return;
    }
    if (isPlace) {
      body.latitude = Number(body.latitude.replace(",", "."));
      body.longitude = Number(body.longitude.replace(",", "."));
      body.price = Number(body.price);
      if (!(Math.abs(body.latitude) <= 90 && Math.abs(body.longitude) <= 180 &&
          Number.isInteger(body.price) && body.price >= 0 && body.price <= 100000000)) {
        setFeedback("Periksa koordinat dan masukkan harga dalam rupiah tanpa pemisah ribuan.");
        return;
      }
    } else {
      if (!dish && !photo) {
        setFeedback("Pilih foto hidangan dari galeri.");
        return;
      }
      body.group = group;
      body.variants = dish?.variants || [{ id: "porsi", name: "Porsi reguler", portion_quantity: 1, portion_unit: "porsi", source: "Pengelola AmbatuEat" }];
    }
    if (photo) body.photo_jpeg = photo.base64;
    setBusy(true);
    setFeedback("");
    try {
      const path = isPlace ? "admin/restaurants" : "admin/regional-foods";
      await a.request(dish ? path + "/" + encodeURIComponent(dish.id) : path, dish ? "PUT" : "POST", body);
      a.reload();
      if (dish) return navigation.goBack();
      setValues({});
      setPhoto(null);
      setFeedback(isPlace ? "Tempat makan ditambahkan ke Jelajah." : "Hidangan ditambahkan ke Katalog.");
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame back={() => navigation.goBack()} title={deleting ? "Hapus hidangan" : dish ? "Edit hidangan" : isPlace ? "Tambah restoran" : kind ? "Tambah hidangan" : "Kelola AmbatuEat"}>
      {a.account?.role !== "admin" ? <Banner text="Masuk dengan akun admin untuk mengelola data." /> : !kind ? (
        <>
          <Row name="Tambah tempat makan" caption="Pin baru di peta Jelajah" onPress={() => navigation.push("Kelola", { kind: "restaurant" })} />
          <Row name="Tambah hidangan" caption="Cerita baru di Katalog" onPress={() => navigation.push("Kelola", { kind: "dish" })} />
          <Row name="Buat jalur resmi" caption="Pilih dan urutkan persinggahan" onPress={() => navigation.navigate("Editor", { official: true })} />
        </>
      ) : deleting ? (
        <>
          <T>{dish?.name} akan dihapus dari Katalog. Menu restoran dan riwayat jalur tetap tersimpan.</T>
          <Button tone="danger" disabled={busy || !dish?.id} onPress={remove}>{busy ? "Menghapus…" : "Hapus dari Katalog"}</Button>
          <Button alt onPress={() => navigation.goBack()}>Batal</Button>
          {!!feedback && <Banner text={feedback} />}
        </>
      ) : (
        <>
          {isPlace && <T>Gunakan nama hidangan yang sama dengan Katalog agar tempat muncul di bagian Dijual di.</T>}
          {(isPlace ? placeFields : dishFields).map(([key, label]) => (
            <Input key={key} label={label} value={values[key] || ""}
              onChangeText={(value) => setValues((previous) => ({ ...previous, [key]: value }))}
              editable={!busy} multiline={key === "story"}
              keyboardType={key === "price" ? "number-pad" : ["latitude", "longitude"].includes(key) ? "numbers-and-punctuation" : "default"}
            />
          ))}
          {!isPlace && <Wrap>{groups.map((item) => (
            <Button key={item} compact alt selected={group === item} onPress={() => setGroup(item)}>{item}</Button>
          ))}</Wrap>}
          {photo ? (
            <Image accessibilityLabel="Pratinjau foto pilihan" source={{ uri: photo.uri }}
              style={{ width: "100%", height: 160, borderRadius: 12 }} resizeMode="cover" />
          ) : dish && <Hero dish={dish.asset_name || dish.name} uri={dish.photo_url} height={160} />}
          <Button alt icon="image-outline" disabled={busy || picking} onPress={pickPhoto}>
            {picking ? "Menyiapkan foto…" : photo || dish ? "Ganti foto" : "Pilih foto dari galeri"}
          </Button>
          <Button disabled={busy || picking} onPress={save}>{busy ? "Menyimpan…" : "Simpan"}</Button>
          {!!feedback && <Banner text={feedback} />}
        </>
      )}
    </Frame>
  );
}
