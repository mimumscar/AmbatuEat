import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { AppState } from "react-native";
import { core, places } from "./service";
import demoCatalog from "./catalog-demo.json";
import bandung from "./bandung-demo.json";
import { dataset } from "../aero/fixtures";
import { dishes } from "./data";

const CT = createContext(null);
export const useAtlas = () => useContext(CT);
const defaults = {
  areas: [],
  saved: [],
  notes: [],
  drafts: [],
  draftProgress: {},
  permission: false,
  weightKg: null,
  consented: false,
};
export function AtlasStore({ children }) {
  const [account, updateAccount] = useState(null),
    [prefs, setPrefs] = useState(defaults),
    [ready, setReady] = useState(false);
  const [list, setList] = useState([]),
    [catalogError, setCatalogError] = useState(""),
    [loading, setLoading] = useState(true),
    [scenario, setScenario] = useState("API");
  const [coords, setCoords] = useState(null),
    [expiry, setExpiry] = useState("");
  const [serverDishes, setServerDishes] = useState([]);
  const [catalogManaged, setCatalogManaged] = useState(false);
  const [hasBandungSeed, setHasBandungSeed] = useState(false);
  const [dishError, setDishError] = useState("");
  const key =
    "atlas-prefs-2:" + encodeURIComponent(account?.username || "@guest");
  const prefsRef = useRef(defaults);
  const identity = useRef(account);
  const [revision, refresh] = useState(0);
  const setAccount = useCallback((value) => {
    identity.current = value;
    updateAccount(value);
    setReady(false);
    setCoords(null);
    prefsRef.current = defaults;
    setPrefs(defaults);
  }, []);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key)
      .then((s) => {
        if (alive && s) {
          const value = { ...defaults, ...JSON.parse(s) };
          prefsRef.current = value;
          setPrefs(value);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [key]);
  useEffect(() => {
    if (!ready || !prefs.permission) return;
    let active = true;
    async function refreshLocation() {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted || !(await Location.hasServicesEnabledAsync())) {
          if (active) setCoords(null);
          return;
        }
        const { coords: position } = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (active) setCoords({ latitude: position.latitude, longitude: position.longitude });
      } catch {
        if (active) setCoords(null);
      }
    }
    if (!coords) refreshLocation();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshLocation();
    });
    return () => {
      active = false;
      subscription.remove();
    };
    // Coordinates are the result of this effect, not a trigger for a new location request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, prefs.permission, key]);
  function edit(fn) {
    const value = { ...prefsRef.current, ...fn(prefsRef.current) };
    prefsRef.current = value;
    setPrefs(value);
    return AsyncStorage.setItem(key, JSON.stringify(value));
  }
  useEffect(() => {
    let active = true;
    core("catalog/dishes")
      .then(({ data, managed, bandung_seed }) => {
        if (active) {
          setServerDishes(data);
          setCatalogManaged(managed === true);
          setHasBandungSeed(bandung_seed === true);
          setDishError("");
        }
      })
      .catch((error) => {
        if (active && error.status !== 404) setDishError(error.message);
      });
    places()
      .then((rows) => {
        if (active) setList(rows);
      })
      .catch((error) => {
        if (active) {
          setCatalogError(error.message);
          setList([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  function reload() {
    setLoading(true);
    setCatalogError("");
    refresh((value) => value + 1);
  }
  const request = useCallback(
    async (path, method, body) => {
      const auth = identity.current;
      try {
        return await core(path, auth?.token, method, body);
      } catch (e) {
        if (e.status === 401 && auth && identity.current === auth) {
          setAccount(null);
          setExpiry("Sesi berakhir. Masuk kembali untuk membuka perjalanan.");
        }
        throw e;
      }
    },
    [setAccount],
  );
  const mode = __DEV__ ? scenario : "API";
  const shown = mode === "API"
    ? [...list, ...bandung.restaurants.filter((place) => !list.some((item) => item.id === place.id))]
    : mode === "Demo data" ? [...demoCatalog, ...bandung.restaurants] : dataset(mode);
  const visibleDishes = catalogManaged ? serverDishes : [...new Map(dishes
    .concat(serverDishes).map((dish) => [dish.name.toLowerCase(), dish])).values()];
  const addedDishes = hasBandungSeed ? [] : bandung.dishes
    .filter((dish) => !visibleDishes.some((item) => item.name.toLowerCase() === dish.name.toLowerCase()))
    .map((dish) => ({ ...dish, id: undefined }));
  return (
    <CT.Provider
      value={{
        account,
        setAccount,
        prefs,
        edit,
        ready,
        coords,
        setCoords,
        list: shown,
        catalogManaged,
        dishes: [...visibleDishes, ...addedDishes],
        dishError,
        loading: mode === "API" && loading,
        catalogError: mode === "API" ? catalogError : "",
        reload,
        request,
        expiry,
        setExpiry,
        scenario,
        setScenario,
      }}
    >
      {children}
    </CT.Provider>
  );
}
