import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from fastapi import HTTPException
from app import main


class MobileIntegrationTests(unittest.TestCase):
    def setUp(self):
        temporary = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.object(main, "DB", str(Path(temporary) / "test.db")))
        self.client = self.enterContext(TestClient(main.app))

    @patch("app.partners.get_json")
    def test_move_passes_user_inputs_and_preserves_estimate(self, upstream):
        upstream.return_value = {"data": {"estimated_kcal": 139.7}}
        result = self.client.get(
            "/api/v1/integrations/move/walking-calories",
            params={"duration_minutes": 30, "weight_kg": 70},
        )
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["data"]["estimated_kcal"], 139.7)
        self.assertIn("weight_kg=70.0", upstream.call_args.args[1])

    @patch.dict("os.environ", {"AMBATUNOURISH_API_KEY": "test-partner-key"})
    @patch("app.partners.get_json")
    def test_menu_estimate_uses_name_without_barcode(self, upstream):
        upstream.return_value = {
            "name": "Contoh pembanding", "basis": "MASS", "basisKnown": True,
            "nutrientsPer100": {"energy": 120, "protein": 0, "fat": None},
            "genericEstimate": {"categoryName": "Hidangan mi"},
        }
        path = "/api/v1/integrations/nourish/menu-estimate"
        response = self.client.post(path, json={"query": " Mi Kocok "})
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()["data"]
        self.assertEqual(data["category"], "Hidangan mi")
        self.assertEqual(data["basis"], "100 g")
        self.assertEqual(data["protein_g"], 0)
        self.assertIsNone(data["fat_g"])
        upstream.assert_called_once_with(
            "https://stb.stei.fun/api/v1", "/partner/products/generic-estimate",
            "AMBATUNOURISH_API_KEY", body={"query": "Mi Kocok"},
        )
        upstream.side_effect = HTTPException(404, "Tidak ditemukan")
        self.assertEqual(self.client.post(path, json={"query": "Menu uji"}).json(), {"data": None})
        self.assertEqual(self.client.post(path, json={"query": "   "}).status_code, 422)

    @patch("app.partners.get_json")
    def test_nourish_preserves_leading_zero_and_distinguishes_zero_from_unknown(self, upstream):
        upstream.return_value = {
            "name": "Produk uji", "basis": "VOLUME", "basisKnown": True,
            "nutrientsPer100": {"energy": 0, "protein": None},
        }
        result = self.client.get("/api/v1/integrations/nourish/products/012345678901")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["data"]["basis"], "100 ml")
        self.assertEqual(result.json()["data"]["energy_kcal"], 0)
        self.assertIsNone(result.json()["data"]["protein_g"])
        self.assertTrue(upstream.call_args.args[1].endswith("/012345678901"))
        self.assertEqual(self.client.get("/api/v1/integrations/nourish/products/abc").status_code, 422)

    def test_catalog_keeps_marker_coordinates_prices_and_menu(self):
        page = self.client.get("/api/restaurants?limit=2").json()
        self.assertEqual(page["meta"]["total_pages"], 10)
        place = page["data"][0]
        self.assertEqual(place["price_range"]["min"], 18000)
        self.assertTrue(place["is_demo"])
        detail = self.client.get(f"/api/restaurants/{place['id']}").json()["data"]
        self.assertTrue(detail["menus"])

    @patch("app.catalog.product")
    def test_match_ranks_same_basis_and_preserves_menu_data(self, product):
        def fake_product(barcode):
            energy = 535 if barcode == "3017620405035" else 590
            return {"data": {"name": barcode, "basis": "100 g", "energy_kcal": energy,
                             "protein_g": 6, "carbohydrate_g": 58, "fat_g": 31}}
        product.side_effect = fake_product
        listing = self.client.get("/api/restaurants/14").json()["data"]
        menu = next(m for m in listing["menus"] if m["name"] == "Roti Oles Cokelat")
        path = f"/api/restaurants/14/menus/{menu['id']}/nutrition-match"
        data = self.client.get(path).json()["data"]
        self.assertEqual(data["product"]["name"], "3017620405035")
        self.assertIsNone(menu["nutrition"])
        self.assertEqual(data["source"], "AmbatuNourish")
