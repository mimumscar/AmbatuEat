import json
import os
from functools import lru_cache
from urllib.error import HTTPError, URLError
from urllib.request import Request, build_opener

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .partners import NoRedirect

router = APIRouter(prefix="/api/v1/routes", tags=["Rute jalan kaki"])


class Waypoint(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class RouteRequest(BaseModel):
    points: list[Waypoint] = Field(min_length=2, max_length=30)


@lru_cache(maxsize=64)
def walking_route(base, coordinates):
    body = {
        "locations": [{"lat": lat, "lon": lon} for lat, lon in coordinates],
        "costing": "pedestrian",
        "format": "osrm",
        "shape_format": "geojson",
        "directions_type": "none",
    }
    request = Request(
        base.rstrip("/") + "/route",
        data=json.dumps(body).encode(),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "AmbatuEat/1.1",
            "X-Client-Id": "pawpaw.stei.fun",
        },
    )
    try:
        with build_opener(NoRedirect()).open(request, timeout=7) as response:
            payload = json.loads(response.read(1_000_001))
    except HTTPError as error:
        if error.code in (400, 404, 422):
            raise HTTPException(422, "Rute jalan kaki tidak ditemukan untuk titik tersebut.") from error
        raise HTTPException(502, "Layanan rute belum bisa menghitung jalur. Coba lagi.") from error
    except (URLError, OSError, ValueError) as error:
        raise HTTPException(502, "Layanan rute belum bisa dihubungi. Coba lagi.") from error
    try:
        route = payload["routes"][0]
        shape = route["geometry"]["coordinates"]
        distance = route["distance"]
        duration = route["duration"]
        if (not 2 <= len(shape) <= 12000 or
                not all(-90 <= lat <= 90 and -180 <= lon <= 180 for lon, lat in shape) or
                not 0 < distance or not 0 < duration):
            raise ValueError("Invalid walking route")
    except (KeyError, IndexError, TypeError, ValueError) as error:
        raise HTTPException(502, "Layanan rute tidak mengembalikan jalur yang dapat ditampilkan.") from error
    return {
        "points": [{"latitude": lat, "longitude": lon} for lon, lat in shape],
        "distance_m": round(distance),
        "duration_seconds": round(duration),
    }


@router.post("/walking")
def preview_walking(body: RouteRequest):
    base = os.getenv("WALKING_ROUTER_URL", "https://valhalla1.openstreetmap.de")
    coordinates = tuple((point.latitude, point.longitude) for point in body.points)
    if len(set(coordinates)) != len(coordinates):
        raise HTTPException(422, "Gunakan titik persinggahan yang berbeda.")
    return {"data": walking_route(base, coordinates)}
