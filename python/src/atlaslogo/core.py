from __future__ import annotations

import base64
import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any

_NON_ALNUM = re.compile(r"[^a-z0-9]+")


def _locate_data_root() -> tuple[Path, Path]:
    pkg_dir = Path(__file__).resolve().parent
    bundled_meta = pkg_dir / "_data" / "meta.json"
    if bundled_meta.exists():
        return bundled_meta, pkg_dir / "_data" / "logos"
    repo_root = pkg_dir.parents[2]
    return repo_root / "dist" / "meta.json", repo_root / "logos"


@lru_cache(maxsize=1)
def load_catalog() -> dict[str, Any]:
    meta_path, _ = _locate_data_root()
    if not meta_path.exists():
        raise FileNotFoundError(
            f"AtlasLogo catalog not found at {meta_path}. Run `npm run build` first."
        )
    return json.loads(meta_path.read_text(encoding="utf-8"))


def _norm_country(code: str | None) -> str | None:
    if not code:
        return None
    c = str(code).lower()
    return "gb" if c == "uk" else c


def get_country(code: str) -> dict[str, Any] | None:
    c = _norm_country(code)
    return next((x for x in load_catalog()["countries"] if x["code"] == c), None)


def get_bank(bank_id: str) -> dict[str, Any] | None:
    return next((b for b in load_catalog()["banks"] if b["id"] == bank_id), None)


def get_merchant(merchant_id: str) -> dict[str, Any] | None:
    return next((m for m in load_catalog()["merchants"] if m["id"] == merchant_id), None)


def get_network(network_id: str) -> dict[str, Any] | None:
    return next((n for n in load_catalog()["networks"] if n["id"] == network_id), None)


def get_category(category_id: str) -> dict[str, Any] | None:
    return next((c for c in load_catalog()["categories"] if c["id"] == category_id), None)


def get_atlas(atlas_id: str) -> dict[str, Any] | None:
    return next((a for a in load_catalog().get("atlas", []) if a["id"] == atlas_id), None)


def get_category_by_mcc(mcc: str | None) -> dict[str, Any] | None:
    if not mcc:
        return None
    code = str(mcc).strip()
    return next((c for c in load_catalog()["categories"] if code in c.get("mccs", [])), None)


def get_country_pack(country: str) -> dict[str, Any]:
    code = _norm_country(country) or ""
    cat = load_catalog()
    return {
        "country": get_country(code) or {"code": code},
        "banks": [b for b in cat["banks"] if b["country"] == code],
        "merchants": [m for m in cat["merchants"] if m["country"] in (code, "global")],
        "atlas": [a for a in cat.get("atlas", []) if a["country"] == code],
    }


def get_region_pack(region: str) -> dict[str, Any]:
    pack = get_country_pack(region)
    return {"region": _norm_country(region) or "", **pack}


def _resolve_file(entry: dict[str, Any] | None, variant: str = "color") -> str | None:
    if not entry:
        return None
    if "logo" in entry and entry["logo"]:
        return entry["logo"].get("file")
    logos = entry.get("logos") or {}
    pick = logos.get(variant) or logos.get("color") or logos.get("duotone") or logos.get("line") or logos.get("icon")
    return pick.get("file") if pick else None


def logo_url(entry: dict[str, Any] | None, base_url: str = "/logos", variant: str = "color") -> str | None:
    file_rel = _resolve_file(entry, variant=variant)
    if not file_rel:
        return None
    return base_url.rstrip("/") + "/" + file_rel


def data_uri(entry: dict[str, Any] | None, variant: str = "color") -> str | None:
    file_rel = _resolve_file(entry, variant=variant)
    if not file_rel:
        return None
    _, logos_dir = _locate_data_root()
    raw = (logos_dir / file_rel).read_bytes()
    mime = "image/svg+xml" if file_rel.endswith(".svg") else "image/png"
    return f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"


def inline_svg(entry: dict[str, Any] | None, variant: str = "color") -> str | None:
    file_rel = _resolve_file(entry, variant=variant)
    if not file_rel or not file_rel.endswith(".svg"):
        return None
    _, logos_dir = _locate_data_root()
    return (logos_dir / file_rel).read_text(encoding="utf-8")


def tokens(text: str | None) -> list[str]:
    if text is None:
        return []
    nfd = unicodedata.normalize("NFD", str(text))
    stripped = "".join(ch for ch in nfd if not unicodedata.combining(ch))
    cleaned = stripped.lower().replace("đ", "d")
    return [t for t in _NON_ALNUM.split(cleaned) if t]


def strip_aggregator(statement: str) -> dict[str, str | None]:
    raw = str(statement or "").strip()
    upper = raw.upper()
    for agg in load_catalog()["aggregators"]:
        for prefix in agg["prefixes"]:
            if upper.startswith(prefix.upper()):
                return {
                    "aggregator": agg["id"],
                    "aggregator_name": agg["name"],
                    "cleaned": raw[len(prefix) :].strip(),
                }
    return {"aggregator": None, "aggregator_name": None, "cleaned": raw}


def _first_index(needle: list[str], haystack: list[str]) -> int | None:
    n = len(needle)
    for start in range(len(haystack) - n + 1):
        if haystack[start : start + n] == needle:
            return start
    return None


@lru_cache(maxsize=1)
def _merchant_index() -> list[dict[str, Any]]:
    index = []
    for merchant in load_catalog()["merchants"]:
        seen: set[str] = set()
        raw_terms = [merchant["name"], *merchant.get("aliases", [])]
        if merchant.get("domain"):
            raw_terms.append(merchant["domain"])
        aliases = []
        for term in raw_terms:
            w = tokens(term)
            if not w:
                continue
            key = " ".join(w)
            if key in seen:
                continue
            seen.add(key)
            aliases.append({"raw": term, "words": w})
        not_with = [tokens(w) for w in merchant.get("notWith", []) if tokens(w)]
        index.append({"merchant": merchant, "aliases": aliases, "not_with": not_with})
    return index


def match_merchant(
    statement: str,
    *,
    country: str | None = None,
    countries: list[str] | None = None,
    region: str | None = None,
    regions: list[str] | None = None,
    mcc: str | None = None,
) -> dict[str, Any] | None:
    agg = strip_aggregator(statement)
    cleaned = str(agg["cleaned"] or "")
    words = tokens(cleaned)
    if not words:
        return None
    compact = "".join(words)

    list_opt = countries or regions
    single_opt = _norm_country(country or region)

    allowed_countries: set[str] | None = None
    if list_opt:
        allowed_countries = {"global", *(c for c in (_norm_country(r) for r in list_opt) if c)}
    elif single_opt and single_opt != "all":
        allowed_countries = {"global", single_opt}

    preferred_country = single_opt if single_opt and single_opt != "all" else None
    hint_mcc = str(mcc).strip() if mcc else None

    best: dict[str, Any] | None = None
    for entry in _merchant_index():
        m = entry["merchant"]
        if allowed_countries and m["country"] not in allowed_countries:
            continue
        if any(_first_index(nw, words) is not None for nw in entry["not_with"]):
            continue

        for alias in entry["aliases"]:
            a_words = alias["words"]
            joined = "".join(a_words)
            # A bare 1-3 letter word (au, DM, BT, ANA) is ordinary text abroad ("AU BON PAIN", "DM AUTO REPAIR"),
            # so a country brand's short alias only counts when the caller says which country the card is from.
            if (
                len(joined) <= 3
                and m["country"] != "global"
                and allowed_countries is None
                and re.fullmatch(r"[A-Za-z0-9]+", alias["raw"])
            ):
                continue
            if len(joined) <= 2:
                # Short aliases (H&M, BT, DM) only count as the statement's first words, where real descriptors put them.
                start = 0 if words[: len(a_words)] == a_words else None
            elif compact == joined:
                start = 0
            else:
                start = _first_index(a_words, words)
            if start is None:
                continue

            length = len(joined)
            country_boost = 1 if preferred_country and m["country"] == preferred_country else 0
            mcc_boost = 1 if hint_mcc and hint_mcc in m.get("mccs", []) else 0
            score = 1000 - start * 40 + length * 8 + country_boost * 15 + mcc_boost * 25

            if best is None or score > best["score"]:
                best = {
                    "merchant": m,
                    "matched_alias": alias["raw"],
                    "start": start,
                    "length": length,
                    "score": score,
                }

    if best is None:
        return None

    confidence = min(
        0.99,
        round(0.78 + min(0.16, best["length"] * 0.015) + (0.05 if best["start"] == 0 else 0.0), 2),
    )
    category = get_category(best["merchant"]["category"]) or get_category_by_mcc(hint_mcc)

    return {
        "merchant": best["merchant"],
        "category": category,
        "aggregator": agg["aggregator"],
        "aggregator_name": agg["aggregator_name"],
        "cleaned": cleaned,
        "matched_alias": best["matched_alias"],
        "country": best["merchant"]["country"],
        "region": best["merchant"]["country"],
        "confidence": confidence,
    }
