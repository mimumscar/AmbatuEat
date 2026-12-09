import React, { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { Banner, Button, Frame, Input, Label, T } from "./ui";
import { core } from "./service";
import { useAtlas } from "./store";

const decimal = value => /^[0-9]+([.,][0-9]+)?$/.test(value.trim())
  ? Number(value.trim().replace(",", "."))
  : NaN;
const number = value => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const estimateWalking = async (minutes, kg) => {
  const { data } = await core(
    `integrations/move/walking-calories?duration_minutes=${minutes}&weight_kg=${kg}`,
  );
  if (!Number.isFinite(data?.estimated_kcal)) throw new Error("Estimasi kalori belum tersedia.");
  return data.estimated_kcal;
};

export function AutomaticWalkingCalories({ distanceMeters, durationSeconds, straightLine = false }) {
  const a = useAtlas();
  const navigation = useNavigation();
  const weight = a.prefs.weightKg;
  const fromRoute = Number.isFinite(durationSeconds) && durationSeconds > 0;
  const duration = fromRoute ? durationSeconds / 60 : distanceMeters * 60 / 4000;
  const minutes = duration > 0 ? Math.max(1, Math.round(duration)) : 0;
  const requestKey = weight + ":" + minutes;
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!weight || !minutes || minutes > 600) return;
    let active = true;
    estimateWalking(minutes, weight).then(
      (kcal) => { if (active) setResult({ requestKey, attempt, kcal }); },
      () => { if (active) setResult({ requestKey, attempt, error: true }); },
    );
    return () => { active = false; };
  }, [weight, minutes, requestKey, attempt]);

  if (!minutes || !a.ready) return null;
  const current = result?.requestKey === requestKey && result.attempt === attempt ? result : null;
  return (
    <>
      <Label>Estimasi kalori jalan kaki</Label>
      {!weight ? (
        <Button alt icon="account-outline" onPress={() => navigation.navigate("Main", { screen: "Profil" })}>
          Isi berat badan di Profil
        </Button>
      ) : minutes > 600 ? (
        <T>Durasi melebihi batas estimasi AmbatuMove.</T>
      ) : !current ? (
        <T accessibilityLiveRegion="polite">Menghitung perkiraan kalori…</T>
      ) : current.error ? (
        <Banner text="Estimasi kalori belum tersedia." action="Coba lagi" onPress={() => retry((count) => count + 1)} />
      ) : (
        <T accessibilityLiveRegion="polite">Sekitar {number(current.kcal)} kkal · {minutes} menit · AmbatuMove</T>
      )}
      {!!weight && minutes <= 600 && (
        <T>{fromRoute ? "Durasi mengikuti rute jalan kaki." : straightLine ? "Berdasarkan jarak garis lurus dengan kecepatan 4 km/jam." : "Berdasarkan perkiraan jarak jalur dengan kecepatan 4 km/jam."}</T>
      )}
    </>
  );
}

export function WalkingCalories({ distanceMeters }) {
  const hasDistance = Number.isFinite(distanceMeters) && distanceMeters > 0;
  const [duration, setDuration] = useState(() =>
    hasDistance ? String(Math.max(1, Math.round(distanceMeters * 60 / 4000))) : "",
  );
  const [weight, setWeight] = useState("");
  const [move, setMove] = useState({});

  async function estimate() {
    if (move.busy) return;
    const minutes = decimal(duration);
    const kg = decimal(weight);
    if (!(minutes > 0 && minutes <= 600 && kg > 0 && kg <= 500)) {
      setMove({ error: "Isi durasi hingga 600 menit dan berat hingga 500 kg. Keduanya harus lebih dari nol." });
      return;
    }
    setMove({ busy: true });
    try {
      const kcal = await estimateWalking(minutes, kg);
      setMove({ data: { kcal, minutes } });
    } catch (error) {
      setMove({ error: error.message });
    }
  }

  return (
    <>
      <Label>Estimasi kalori jalan kaki</Label>
      {hasDistance && <T>Durasi awal dihitung dari jarak jalur dengan asumsi kecepatan 4 km/jam. Kamu bisa mengubahnya.</T>}
      <Input label="Durasi (menit)" value={duration} onChangeText={(value) => { setDuration(value); setMove({}); }} editable={!move.busy} keyboardType="decimal-pad" />
      <Input label="Berat badan (kg)" value={weight} onChangeText={(value) => { setWeight(value); setMove({}); }} editable={!move.busy} keyboardType="decimal-pad" />
      <Button onPress={estimate} disabled={!!move.busy}>Hitung estimasi</Button>
      {move.busy && <Banner busy text="Menghubungi AmbatuMove…" />}
      {move.error && <Banner text={move.error} />}
      {move.data && <T accessibilityLiveRegion="polite">Sekitar {number(move.data.kcal)} kkal · {number(move.data.minutes)} menit jalan kaki</T>}
    </>
  );
}

export function Calories({ navigation }) {
  const [barcode, setBarcode] = useState("");
  const [nourish, setNourish] = useState({});

  async function lookup() {
    const code = barcode.trim();
    if (!/^[0-9]{4,24}$/.test(code)) {
      setNourish({ error: "Masukkan 4–24 angka sesuai barcode pada kemasan." });
      return;
    }
    setNourish({ busy: true });
    try {
      const { data } = await core("integrations/nourish/products/" + code);
      setNourish({ data });
    } catch (error) {
      setNourish({ error: error.message });
    }
  }

  return (
    <Frame back={() => navigation.goBack()} title="Kalori dan gizi">
      <WalkingCalories />

      <Label>AmbatuNourish · Produk kemasan</Label>
      <Input label="Barcode produk" value={barcode} onChangeText={setBarcode} keyboardType="number-pad" maxLength={24} />
      <Button tone="category" onPress={lookup} disabled={!!nourish.busy}>Cari produk</Button>
      {nourish.busy && <Banner busy text="Menghubungi AmbatuNourish…" />}
      {nourish.error && <Banner text={nourish.error} />}
      {nourish.data && (
        <>
          <T>{[nourish.data.name, nourish.data.brand].filter(Boolean).join(" · ")}</T>
          {nourish.data.basis ? (
            <T>
              Per {nourish.data.basis}{"\n"}
              {[
                ["Energi", "energy_kcal", "kkal"],
                ["Protein", "protein_g", "g"],
                ["Karbohidrat", "carbohydrate_g", "g"],
                ["Lemak", "fat_g", "g"],
              ].map(([label, field, unit]) =>
                label + " " + (nourish.data[field] == null ? "belum tersedia" : number(nourish.data[field]) + " " + unit)
              ).join("\n")}
            </T>
          ) : <T>Informasi gizi belum tersedia.</T>}
        </>
      )}
    </Frame>
  );
}
