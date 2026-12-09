import Constants from "expo-constants";
import { Platform } from "react-native";

const publicCore = "https://pawpaw.stei.fun";
const manifestUrl = Constants.manifest2?.launchAsset?.url;
const previewOrigin =
  Platform.OS === "web"
    ? globalThis.location?.origin
    : manifestUrl
      ? new URL(manifestUrl).origin
      : undefined;

export const coreBase =
  process.env.EXPO_PUBLIC_CORE_URL ||
  (__DEV__ && previewOrigin ? previewOrigin + "/atlas/core" : publicCore);
const catalogBase =
  process.env.EXPO_PUBLIC_CATALOG_URL ||
  (__DEV__ && previewOrigin ? previewOrigin + "/atlas/catalog" : coreBase);

export const mediaUrl = (uri) =>
  uri?.startsWith("/api/v1/catalog/photos/") ? coreBase + uri : uri;

export async function call(
  path,
  { token, method = "GET", body, catalog = false } = {},
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 13000);
  try {
    const r = await fetch((catalog ? catalogBase : coreBase) + path, {
      signal: controller.signal,
      method,
      headers: {
        Accept: "application/json",
        ...(body && { "Content-Type": "application/json" }),
        ...(token && { Authorization: "Bearer " + token }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg =
        typeof json.detail === "string"
          ? json.detail
          : {
              401: "Akun atau sesi tidak berlaku. Masuk kembali.",
              404: "Data ini belum tersedia di server.",
              422: "Periksa kembali isianmu.",
              429: "Terlalu banyak permintaan. Coba sebentar lagi.",
            }[r.status] || "Server belum bisa melayani permintaan.";
      const err = new Error(msg);
      err.status = r.status;
      throw err;
    }
    return json;
  } catch (e) {
    if (e.status) throw e;
    throw new Error(
      "Koneksi ke API terputus. Periksa jaringan, lalu coba lagi.",
    );
  } finally {
    clearTimeout(timer);
  }
}
export async function places() {
  let page = 1,
    all = [],
    total;
  do {
    const response = await call("/api/restaurants?limit=50&page=" + page, {
      catalog: true,
    });
    all = all.concat(response.data);
    total = response.meta.total_pages;
    page++;
  } while (page <= total);
  return all;
}
export const placeDetail = (id) =>
  call("/api/restaurants/" + encodeURIComponent(id), { catalog: true }).then(
    (r) => r.data,
  );
export const core = (path, token, method = "GET", body) =>
  call("/api/v1/" + path, { token, method, body });

export const menuEstimate = (query) =>
  core("integrations/nourish/menu-estimate", null, "POST", { query }).then(
    (response) => response.data,
  );
