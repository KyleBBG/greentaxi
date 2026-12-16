import json
import re
import urllib.request
from datetime import datetime, timezone, timedelta

# 機電工程署（EMSD）專用石油氣加氣站上限價格網頁
EMSD_URL = "https://www.emsd.gov.hk/tc/gas_safety/lpg_vehicle_scheme/dedicated_lpg_filling_stations/ceiling_prices/index.html"

def fetch_emsd_prices():
    req = urllib.request.Request(
        EMSD_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; GTaxiLpgBot/1.0)"}
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    # 清除 HTML 標籤，方便比對文字同價錢
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", text)

    # 嘗試從頁面抽取各專用氣站價錢（HK$ X.XX）
    def extract_price(keyword):
        m = re.search(rf"{keyword}.*?(\$?\s*\d+\.\d{{2}})", text)
        if m:
            val = re.sub(r"[^\d.]", "", m.group(1))
            try:
                return float(val)
            except ValueError:
                return None
        return None

    yuen_long = extract_price("德業街")
    tuen_mun = extract_price("業旺路")
    fanling = extract_price("安居街")

    return {
        "yuen_long": {"price": yuen_long} if yuen_long else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "tuen_mun": {"price": tuen_mun} if tuen_mun else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "fanling": {"price": fanling} if fanling else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        # 下列三個屬一般油站／非專用氣站（無政府上限價）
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
        # 若暫時連線失敗，保留原有檔案（如不存在則建立後備檔）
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
