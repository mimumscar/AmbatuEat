from concurrent.futures import ThreadPoolExecutor
import json
import os
import re
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from .partners import nutrient, product

router = APIRouter(prefix="/api/restaurants", tags=["Tempat makan"])


def base_restaurants():
    configured = os.getenv("CATALOG_PATH")
    if configured:
        path = Path(configured)
    elif os.getenv("SEED_DEMO", "true").lower() == "true":
        path = Path(__file__).with_name("catalog-demo.json")
        demo = json.loads(path.read_text(encoding="utf-8"))
        bandung = json.loads(path.with_name("bandung-demo.json").read_text(encoding="utf-8"))
        return demo + bandung["restaurants"]
    else:
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def restaurants():
    from .main import db

    with db() as conn:
        added = conn.execute("SELECT body FROM restaurants ORDER BY id DESC").fetchall()
    return [json.loads(row["body"]) for row in added] + base_restaurants()


@router.get("")
def list_places(limit: int = Query(50, ge=1, le=100), page: int = Query(1, ge=1)):
    rows = restaurants()
    start = (page - 1) * limit
    return {
        "data": [
            {
                **{key: value for key, value in row.items() if key != "menus"},
                "food_names": list(dict.fromkeys(menu["food"]["name"] for menu in row["menus"])),
            }
            for row in rows[start:start + limit]
        ],
        "meta": {"total_pages": (len(rows) + limit - 1) // limit},
    }


@router.get("/{place_id}")
def place_detail(place_id: int):
    for row in restaurants():
        if row["id"] == place_id:
            return {"data": row}
    raise HTTPException(404, "Tempat makan tidak ditemukan.")

@router.get("/{place_id}/menus/{menu_id}/nutrition-match")
def menu_nutrition(place_id: int, menu_id: int):
    place = place_detail(place_id)["data"]
    menu = next((item for item in place["menus"] if item["id"] == menu_id), None)
    if menu is None:
        raise HTTPException(404, "Menu tidak ditemukan.")
    reference = menu.get("nutrition_reference")
    if not reference:
        return {"data": None}

    bases = {"100 g", "100 ml"}
    basis = reference.get("basis")
    profile = reference.get("profile") or {}
    weights = {"energy_kcal": 4, "protein_g": 9, "carbohydrate_g": 4, "fat_g": 9}
    fields = [field for field in weights if nutrient(profile.get(field)) is not None]
    if basis not in bases or "energy_kcal" not in fields or len(fields) < 3:
        return {"data": None}

    barcodes = list(dict.fromkeys(reference.get("candidate_barcodes", [])))
    barcodes = [code for code in barcodes if isinstance(code, str) and re.fullmatch(r"[0-9]{4,24}", code)][:3]

    def lookup(code):
        try:
            return product(code)["data"], False
        except HTTPException as error:
            return None, error.status_code != 404

    with ThreadPoolExecutor(max_workers=3) as pool:
        responses = list(pool.map(lookup, barcodes))

    matches = []
    for candidate, _ in responses:
        if not candidate or candidate["basis"] != basis:
            continue
        if any(nutrient(candidate.get(field)) is None for field in fields):
            continue
        score = sum(
            abs(candidate[field] - profile[field]) / max(profile[field], weights[field])
            for field in fields
        ) / len(fields)
        matches.append((score, candidate))
    if not matches and any(failed for _, failed in responses):
        raise HTTPException(502, "Pencocokan AmbatuNourish belum bisa dilakukan. Coba lagi nanti.")
    if not matches:
        return {"data": None}

    score, candidate = min(matches, key=lambda match: match[0])
    if score > 0.35:
        if any(failed for _, failed in responses):
            raise HTTPException(502, "Sebagian produk pembanding belum bisa diperiksa. Coba lagi nanti.")
        return {"data": None}
    return {"data": {
        "source": "AmbatuNourish",
        "reference_label": reference.get("label"),
        "candidates_complete": not any(failed for _, failed in responses),
        "product": candidate,
    }}
