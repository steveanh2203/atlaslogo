import json
import unittest
from pathlib import Path

from atlaslogo import (
    data_uri,
    get_atlas,
    get_bank,
    get_category_by_mcc,
    get_country,
    get_country_pack,
    inline_svg,
    logo_url,
    match_merchant,
)

REPO_ROOT = Path(__file__).resolve().parents[2]


class TestAtlasLogoPythonSDK(unittest.TestCase):
    def test_lookups_country_packs_and_atlas(self) -> None:
        self.assertEqual(get_country("jp")["currency"], "JPY")
        mufg = get_bank("mufg")
        self.assertIsNotNone(mufg)
        self.assertEqual(mufg["name"], "MUFG Bank")
        self.assertTrue((data_uri(mufg) or "").startswith("data:image/svg+xml;base64,"))
        self.assertIn("<svg", inline_svg(mufg) or "")

        tokyo = get_atlas("tokyo")
        self.assertIsNotNone(tokyo)
        self.assertEqual(logo_url(tokyo, "/logos", "seal"), "/logos/atlas/tokyo-seal.svg")
        self.assertEqual(get_category_by_mcc("5411")["id"], "groceries")

        jp_pack = get_country_pack("jp")
        self.assertTrue(any(b["id"] == "mufg" for b in jp_pack["banks"]))
        self.assertFalse(any(b["id"] == "chase" for b in jp_pack["banks"]))
        self.assertTrue(any(m["id"] == "lawson" for m in jp_pack["merchants"]))
        self.assertTrue(any(a["id"] == "tokyo" for a in jp_pack["atlas"]))

    def test_shared_statement_fixtures_parity(self) -> None:
        fixtures = json.loads((REPO_ROOT / "data/fixtures/statements.json").read_text(encoding="utf-8"))
        for tc in fixtures:
            with self.subTest(statement=tc["statement"]):
                hit = match_merchant(tc["statement"], country=tc["country"])
                actual_id = hit["merchant"]["id"] if hit else None
                self.assertEqual(actual_id, tc["expectedId"])
                if tc["expectedId"]:
                    self.assertEqual(hit["aggregator"], tc["expectedAggregator"])


if __name__ == "__main__":
    unittest.main()
