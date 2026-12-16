import json
import re
import urllib.request
from datetime import datetime, timezone, timedelta

EMSD_URL = "https://www.emsd.gov.hk/tc/gas_safety/lpg_vehicle_scheme/auto_lpg_prices/index.html"


def clean_cell(raw_html: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw_html)
    txt = txt.replace("&nbsp;", " ").replace("&amp;", "&")
    return re.sub(r"\s+", " ", txt).strip()


def parse_table_prices(html: str) -> dict:
    """
    解析 EMSD 表格：每行 <tr> 內第一欄為氣站位置，後續欄為各月價格，取最後一個有效浮點數作為最新月份上限價。
    """
    found = {}
    rows = re.findall(r"<tr\b[^>]*>(.*?)</tr>", html, flags=re.IGNORECASE | re.DOTALL)

    for row in rows:
        cells = re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row, flags=re.IGNORECASE | re.DOTALL)
        if len(cells) < 2:
            continue

        station_label = clean_cell(cells[0])
        if not station_label:
            continue

        # 收集該列所有價格數字（例如 4.74, 4.90），取最後一格最新月份數值
        prices = []
        for c in cells[1:]:
            val_str = clean_cell(c)
            m = re.fullmatch(r"\$?\s*(\d+\.\d{2})", val_str)
            if m:
                try:
                    num = float(m.group(1))
                    if 0.5 <= num <= 30.0:
                        prices.append(num)
                except ValueError:
                    pass

        if prices:
            found[station_label] = prices[-1]

    return found


def match_price(table_map: dict, keywords: list):
    for label, price in table_map.items():
        for kw in keywords:
            if kw in label:
                return price
    return None


def fetch_emsd_prices():
    req = urllib.request.Request(
        EMSD_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; GTaxiLpgBot/1.0)"}
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    table_map = parse_table_prices(html)
    print("Parsed table stations:", table_map)

    yuen_long = match_price(table_map, ["德業街"])
    tuen_mun = match_price(table_map, ["業旺路"])
    fanling = match_price(table_map, ["安居街"])

    return {
        "yuen_long": {"price": yuen_long} if yuen_long is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "tuen_mun": {"price": tuen_mun} if tuen_mun is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "fanling": {"price": fanling} if fanling is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "sha_tin": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"},
        "tai_po": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"},
        "airport": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"}
    }


def main():
    hk_tz = timezone(timedelta(hours=8))
    now_str = datetime.now(hk_tz).strftime("%Y-%m-%d %H:%M")

    try:
        stations = fetch_emsd_prices()
    except Exception as e:
        print(f"Fetch failed: {e}")
        try:
            with open("lpg-prices.json", "r", encoding="utf-8") as f:
                existing = json.load(f)
            existing["updated_at"] = f"{now_str}（沿用上次成功紀錄）"
            with open("lpg-prices.json", "w", encoding="utf-8") as f:
                json.dump(existing, f, ensure_ascii=False, indent=2)
            return
        except FileNotFoundError:
            stations = {
                "yuen_long": {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
                "tuen_mun": {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
                "fanling": {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
                "sha_tin": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"},
                "tai_po": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"},
                "airport": {"price": None, "note": "非專用氣站（以油站現場牌價為準）"}
            }

    output = {
        "updated_at": now_str,
        "stations": stations
    }

    with open("lpg-prices.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print("Updated lpg-prices.json:", output)


if __name__ == "__main__":
    main()
