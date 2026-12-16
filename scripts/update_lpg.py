import json
import re
import urllib.request
from datetime import datetime, timezone, timedelta

# 機電工程署（EMSD）車用石油氣上限價格網頁
EMSD_URL = "https://www.emsd.gov.hk/tc/gas_safety/lpg_vehicle_scheme/auto_lpg_prices/index.html"


def fetch_emsd_prices():
    req = urllib.request.Request(
        EMSD_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; GTaxiLpgBot/1.0)"}
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    # 清除 HTML 標籤與多餘空白，方便比對文字同價錢
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", text)

    # 按營運商（中石化 / 埃索）或相關關鍵字抽取每公升上限價（格式如 3.45 或 $3.45）
    def extract_price(keywords):
        for kw in keywords:
            m = re.search(rf"{kw}[^0-9]{{0,60}}(\d+\.\d{{2}})", text, re.IGNORECASE)
            if m:
                try:
                    val = float(m.group(1))
                    if 1.0 <= val <= 15.0:
                        return val
                except ValueError:
                    pass
        return None

    sinopec_price = extract_price(["中石化", "Sinopec"])
    esso_price = extract_price(["埃索", "Esso"])

    # 備用：若網頁只列出單一通用上限價或不同排版，抽取第一個合理氣價
    if sinopec_price is None and esso_price is None:
        m_any = re.search(r"(?:上限價格|上限價|每公升|HK\$|\$)[^0-9]{0,30}(\d+\.\d{2})", text)
        if m_any:
            try:
                val = float(m_any.group(1))
                if 1.0 <= val <= 15.0:
                    sinopec_price = val
                    esso_price = val
            except ValueError:
                pass

    return {
        "yuen_long": {"price": sinopec_price} if sinopec_price is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "tuen_mun": {"price": sinopec_price} if sinopec_price is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
        "fanling": {"price": esso_price} if esso_price is not None else {"price": None, "note": "專用氣站（以油站現場牌價為準）"},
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
