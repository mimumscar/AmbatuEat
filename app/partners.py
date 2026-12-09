import json
import math
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

from fastapi import APIRouter, HTTPException, Path, Query
from pydantic import BaseModel, Field, field_validator

router = APIRouter(prefix="/api/v1/integrations", tags=["Integrasi mitra"])


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # Keep partner credentials on the configured service.
        return None


def get_json(base, path, key_name, *, body=None):
    headers = {"Accept": "application/json", "User-Agent": "AmbatuEat/1.1"}
    key = os.getenv(key_name, "").strip()
    if key:
        headers["X-API-Key"] = key
    if body is not None:
        headers["Content-Type"] = "application/json"
    try:
        request = Request(
            base + path, headers=headers,
            data=json.dumps(body).encode("utf-8") if body is not None else None,
        )
        with build_opener(NoRedirect()).open(request, timeout=6) as response:
            payload = json.loads(response.read(512_001))
    except HTTPError as error:
        if error.code == 404:
            raise HTTPException(404, "Data tidak ditemukan di layanan mitra.") from error
        if error.code == 429:
            raise HTTPException(503, "Layanan mitra sedang sibuk. Coba lagi nanti.") from error
        raise HTTPException(502, "Layanan mitra menolak atau gagal memproses permintaan.") from error
    except (URLError, OSError, ValueError) as error:
        raise HTTPException(502, "Layanan mitra belum bisa dihubungi.") from error
    if not isinstance(payload, dict):
        raise HTTPException(502, "Format respons layanan mitra tidak sesuai.")
    return payload


def nutrient(value):
    return value if type(value) in (int, float) and math.isfinite(value) and value >= 0 else None


@router.get("/move/walking-calories")
def walking_calories(
    duration_minutes: float = Query(gt=0, le=600),
    weight_kg: float = Query(gt=0, le=500),
):
    query = urlencode(dict(activity="walking", intensity="moderate",
                           duration_minutes=duration_minutes, weight_kg=weight_kg))
    response = get_json("https://nizdri.stei.fun/api/v1",
                        "/calories/estimate?" + query, "AMBATUMOVE_API_KEY")
    data = response.get("data")
    kcal = nutrient(data.get("estimated_kcal")) if isinstance(data, dict) else None
    if kcal is None:
        raise HTTPException(502, "AmbatuMove tidak mengembalikan estimasi kalori.")
    return {"data": {"estimated_kcal": kcal, "duration_minutes": duration_minutes}}


@router.get("/nourish/products/{barcode}")
def product(barcode: str = Path(pattern=r"^[0-9]{4,24}$")):
    data = get_json("https://stb.stei.fun/api/v1",
                    "/partner/products/barcode/" + barcode, "AMBATUNOURISH_API_KEY")
    return {"data": normalize_nourish(data)}


def normalize_nourish(data):
    if not isinstance(data.get("name"), str):
        raise HTTPException(502, "AmbatuNourish tidak mengembalikan data produk.")
    basis_by_type = {"MASS": "100 g", "VOLUME": "100 ml"}
    basis = basis_by_type.get(data.get("basis")) if data.get("basisKnown") is True else None
    values = data.get("nutrientsPer100")
    values = values if basis and isinstance(values, dict) else {}
    return {
        "name": data["name"], "brand": data.get("brand"), "basis": basis,
        "energy_kcal": nutrient(values.get("energy")),
        "protein_g": nutrient(values.get("protein")),
        "carbohydrate_g": nutrient(values.get("carbohydrate")),
        "fat_g": nutrient(values.get("fat")),
    }


class MenuEstimate(BaseModel):
    query: str = Field(min_length=2, max_length=150)

    @field_validator("query", mode="before")
    @classmethod
    def strip_query(cls, value):
        return value.strip() if isinstance(value, str) else value


@router.post("/nourish/menu-estimate")
def menu_estimate(body: MenuEstimate):
    if not os.getenv("AMBATUNOURISH_API_KEY", "").strip():
        raise HTTPException(503, "Perkiraan gizi belum tersedia.")
    try:
        data = get_json(
            "https://stb.stei.fun/api/v1",
            "/partner/products/generic-estimate",
            "AMBATUNOURISH_API_KEY",
            body={"query": body.query},
        )
    except HTTPException as error:
        if error.status_code == 404:
            return {"data": None}
        raise
    estimate = normalize_nourish(data)
    nutrient_keys = ("energy_kcal", "protein_g", "carbohydrate_g", "fat_g")
    if not estimate["basis"] or all(estimate[key] is None for key in nutrient_keys):
        return {"data": None}
    generic = data.get("genericEstimate")
    category = generic.get("categoryName") if isinstance(generic, dict) else None
    estimate["category"] = category if isinstance(category, str) else None
    return {"data": estimate}
