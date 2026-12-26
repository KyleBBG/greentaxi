import ast
import json
import re
import urllib.request
from datetime import datetime, timezone, timedelta
from urllib.parse import urljoin, urlparse

EMSD_PAGE_URL = "https://www.emsd.gov.hk/tc/gas_safety/lpg_vehicle_scheme/auto_lpg_prices/index.html"
FALLBACK_JS_URL = "https://www.emsd.gov.hk/tc/gas_safety/lpg_vehicle_scheme/auto_lpg_prices/list_LPGPrice_390.js"

# 全港 12 個專用石油氣站（對應 EMSD records3 第一列站名）
DEDICATED_STATIONS = [
    ("kwai_chung", ["葵安道"]),
    ("mei_foo", ["深旺道"]),
    ("kwun_tong", ["偉樂街"]),
    ("kowloon_bay", ["祥業街"]),
    ("west_kowloon", ["翱翔道"]),
    ("tai_po", ["元洲仔"]),
    ("yuen_long", ["德業街"]),
    ("ma_on_shan", ["恆耀街", "恒耀街"]),
    ("wan_chai", ["馬師道"]),
    ("sheung_wan", ["豐物道"]),
    ("tuen_mun", ["業旺路"]),
    ("chai_wan", ["豐業街"]),
]

# 常用非專用氣站（不設政府上限價，以油站現場牌價為準）
NON_DEDICATED_KEYS = [
    "sha_tin",
    "tai_po_industrial",
    "airport",
]

NON_DEDICATED_NOTE = "非專用氣站（不設政府上限價・以現場牌價為準）"
DEDICATED_FALLBACK_NOTE = "專用氣站（以油站現場牌價為準）"


def fetch_text(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; GTaxiLpgBot/1.0)"}
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read(2 * 1024 * 1024).decode("utf-8", errors="ignore")


def resolve_records_js_url() -> str:
    try:
        page_html = fetch_text(EMSD_PAGE_URL)
        m = re.search(r"""src=["']([^"']*list_LPGPrice_[^"']*\.js)["']""", page_html, flags=re.IGNORECASE)
        if m:
            candidate = urljoin(EMSD_PAGE_URL, m.group(1))
            parsed = urlparse(candidate)
            if parsed.scheme == "https" and parsed.netloc == "www.emsd.gov.hk":
                return candidate
    except Exception as e:
        print(f"Page lookup warning: {e}")
    return FALLBACK_JS_URL


def parse_records3_prices(js_text: str) -> dict:
    """
    解析 records3：
    - records3[0] 為各專用氣站名稱
    - records3[1:] 為各月份列
    由尾往前搵最後一個包含有效數值嘅月份列，再對應返各站最新上限價。
    """
    m = re.search(r"var\s+records3\s*=\s*(\[\[.*?\]\])\s*;", js_text, flags=re.DOTALL)
    if not m:
        raise ValueError("Cannot find var records3 in JS")

    rows = ast.literal_eval(m.group(1))
    if not isinstance(rows, list) or len(rows) < 2:
        raise ValueError("Invalid records3 rows")

    headers = [str(h).replace("\n", " ").strip() for h in rows[0]]

    latest_row = None
    for r in reversed(rows[1:]):
        if isinstance(r, list) and len(r) >= 2:
            for cell in r[1:]:
                s = str(cell).strip()
                if s:
                    try:
                        float(s)
                        latest_row = r
                        break
                    except ValueError:
                        pass
            if latest_row is not None:
                break

    if not latest_row:
        raise ValueError("No valid price row found in records3")

    station_prices = {}
    for idx, col_name in enumerate(headers):
        if idx == 0 or idx >= len(latest_row):
            continue
        raw_val = str(latest_row[idx]).strip()
        if not raw_val:
            continue
        try:
            num = float(raw_val)
            if 0.5 <= num <= 30.0:
                station_prices[col_name] = num
        except ValueError:
            pass

    return station_prices


def match_price(price_map: dict, keywords: list):
    for label, price in price_map.items():
        for kw in keywords:
            if kw in label:
                return price
    return None


def build_non_dedicated_map() -> dict:
    return {
        key: {"price": None, "note": NON_DEDICATED_NOTE}
        for key in NON_DEDICATED_KEYS
    }


def build_dedicated_fallback_map() -> dict:
    return {
        key: {"price": None, "note": DEDICATED_FALLBACK_NOTE}
        for key, _ in DEDICATED_STATIONS
    }


def fetch_all_stations() -> dict:
    js_url = resolve_records_js_url()
    print("Fetching LPG records JS:", js_url)
    js_text = fetch_text(js_url)

    price_map = parse_records3_prices(js_text)
    print("Parsed records3 latest prices:", price_map)

    stations = {}
    for key, keywords in DEDICATED_STATIONS:
        val = match_price(price_map, keywords)
        if val is not None:
            stations[key] = {"price": val}
        else:
            stations[key] = {"price": None, "note": DEDICATED_FALLBACK_NOTE}

    stations.update(build_non_dedicated_map())
    return stations


def main():
    hk_tz = timezone(timedelta(hours=8))
    now_str = datetime.now(hk_tz).strftime("%Y-%m-%d %H:%M")

    try:
        stations = fetch_all_stations()
    except Exception as e:
        print(f"Fetch failed: {e}")
        try:
            with open("lpg-prices.json", "r", encoding="utf-8") as f:
                existing = json.load(f)
            existing["updated_at"] = f"{now_str}（沿用上次成功紀錄）"
            existing_stations = existing.get("stations", {})
            for key, _ in DEDICATED_STATIONS:
                existing_stations.setdefault(key, {"price": None, "note": DEDICATED_FALLBACK_NOTE})
            for key in NON_DEDICATED_KEYS:
                existing_stations[key] = {"price": None, "note": NON_DEDICATED_NOTE}
            existing["stations"] = existing_stations
            with open("lpg-prices.json", "w", encoding="utf-8") as f:
                json.dump(existing, f, ensure_ascii=False, indent=2)
            return
        except FileNotFoundError:
            stations = build_dedicated_fallback_map()
            stations.update(build_non_dedicated_map())

    output = {
        "updated_at": now_str,
        "stations": stations
    }

    with open("lpg-prices.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print("Updated lpg-prices.json:", output)


if __name__ == "__main__":
    main()
