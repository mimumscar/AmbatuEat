import React, { useEffect, useState } from "react";
import { Banner, Label, T } from "./ui";
import { menuEstimate } from "./service";

const nutrients = [
  ["Energi", "energy_kcal", "kkal"],
  ["Protein", "protein_g", "g"],
  ["Karbohidrat", "carbohydrate_g", "g"],
  ["Lemak", "fat_g", "g"],
];

export function MenuNutrition({ query }) {
  const [estimate, setEstimate] = useState(null);
  const [status, setStatus] = useState("loading");
  const [attempt, retry] = useState(0);

  useEffect(() => {
    let active = true;
    menuEstimate(query).then(
      (data) => {
        if (!active) return;
        setEstimate(data);
        setStatus(data ? "ready" : "empty");
      },
      () => { if (active) setStatus("error"); },
    );
    return () => { active = false; };
  }, [query, attempt]);


  return (
    <>
      <Label>Perkiraan gizi dari AmbatuNourish</Label>
      {status === "loading" && <Banner busy text="Mengambil perkiraan gizi…" />}
      {status === "empty" && <T>Perkiraan gizi belum tersedia.</T>}
      {status === "error" && (
        <Banner text="Perkiraan gizi belum tersedia." action="Coba lagi" onPress={() => {
          setStatus("loading");
          retry((count) => count + 1);
        }} />
      )}
      {status === "ready" && estimate && (
        <>
          <T>Per {estimate.basis} · Acuan {estimate.category || estimate.name}</T>
          {nutrients.map(([label, key, unit]) => estimate[key] == null ? null : (
            <T key={key}>{label} {estimate[key].toLocaleString("id-ID")} {unit}</T>
          ))}
          <T>Nilai acuan bersifat umum. Resep dan porsi restoran dapat berbeda.</T>
        </>
      )}
    </>
  );
}
