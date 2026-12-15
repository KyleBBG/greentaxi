(function initManifest() {
  const manifestData = {
    name: "新界的士（綠的）新手防禁區導航",
    short_name: "綠的防禁區",
    start_url: window.location.href,
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    icons: [{
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%23047857'/><text x='50' y='64' font-size='52' text-anchor='middle' fill='white'>🚖</text></svg>",
      sizes: "192x192",
      type: "image/svg+xml"
    }]
  };
  const blob = new Blob([JSON.stringify(manifestData)], { type: "application/json" });
  const manifestEl = document.getElementById("pwa-manifest");
  if (manifestEl) manifestEl.setAttribute("href", URL.createObjectURL(blob));
})();

function setFontSize(size) {
  document.documentElement.setAttribute("data-font", size);
  localStorage.setItem("gtaxi_font", size);
  document.querySelectorAll(".font-switch .mini-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-font-size") === size);
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("gtaxi_theme", theme);
  const btn = document.getElementById("theme-toggle-btn");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (btn) btn.textContent = theme === "dark" ? "☀️ 光" : "🌙 暗";
  if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#0f172a" : "#f8fafc");
}

(function restoreDisplayPrefs() {
  setFontSize(localStorage.getItem("gtaxi_font") || "medium");
  applyTheme(localStorage.getItem("gtaxi_theme") || "dark");
})();

function switchTab(tabName, btnEl) {
  document.querySelectorAll(".tab-content").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach((el) => el.classList.remove("active"));
  const target = document.getElementById("tab-" + tabName);
  if (target) target.classList.add("active");
  if (btnEl) btnEl.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =========================================================
// 分水嶺座標與背景 GPS 圍欄自動提醒引擎
// =========================================================
const WAYPOINT_COORDS = {
  "城門隧道收費廣場": { lat: 22.3822, lng: 114.1485, radius: 480 },
  "青荃橋": { lat: 22.3635, lng: 114.1098, radius: 450 },
  "西貢市中心": { lat: 22.3818, lng: 114.2735, radius: 550 },
  "影業路": { lat: 22.3185, lng: 114.2645, radius: 400 }
};

let waypointWatchId = null;
let waypointAlertTriggered = false;

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function stopWaypointTracker() {
  if (waypointWatchId !== null && "geolocation" in navigator) {
    navigator.geolocation.clearWatch(waypointWatchId);
    waypointWatchId = null;
  }
  waypointAlertTriggered = false;
}

async function startWaypointTracker(checkpointName, nextButtonObj) {
  stopWaypointTracker();
  const target = WAYPOINT_COORDS[checkpointName];
  if (!target || !("geolocation" in navigator)) return;

  // 請求通知權限（供 Android 背景彈系統通知橫幅）
  if ("Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (err) {}
  }

  const alertBox = document.getElementById("step3-alert");
  if (alertBox) {
    alertBox.className = "route-alert-box";
    alertBox.innerHTML = `📡 <strong>GPS 監測中：</strong>駛近「${checkpointName}」時會自動提示接下一步（iPhone 用戶過隧道後請切換返此畫面按第 2 步）。`;
  }

  waypointWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      if (waypointAlertTriggered) return;
      const dist = getDistanceMeters(pos.coords.latitude, pos.coords.longitude, target.lat, target.lng);
      if (dist <= target.radius) {
        waypointAlertTriggered = true;
        triggerNextStepAlert(checkpointName, nextButtonObj);
      }
    },
    null,
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
  );
}

function triggerNextStepAlert(checkpointName, nextBtn) {
  // 1. 手機震動提示
  if ("vibrate" in navigator) {
    navigator.vibrate([300, 150, 300, 150, 400]);
  }

  // 2. 更新網頁內提示橫幅並高亮下一步按鈕
  const alertBox = document.getElementById("step3-alert");
  if (alertBox) {
    alertBox.className = "route-alert-box safe-alert";
    alertBox.innerHTML = `✅ <strong>已到達「${checkpointName}」！</strong>請即按下面高亮按鈕開啟下一步導航：`;
  }

  const nextEl = document.getElementById("next-step-target-btn");
  if (nextEl) {
    nextEl.style.border = "3px solid #fbbf24";
    nextEl.style.transform = "scale(1.02)";
    nextEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // 3. 發送系統通知橫幅（Android 背景可見，點擊直接開啟下一步 Google Maps）
  if ("Notification" in window && Notification.permission === "granted" && nextBtn) {
    const nextUrl = nextBtn.dest
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(nextBtn.dest)}&travelmode=driving`
      : "https://www.google.com/maps/dir/?api=1&travelmode=driving";

    try {
      const notif = new Notification(`🚖 已到達${checkpointName}！`, {
        body: `按此即刻開啟：${nextBtn.label}`,
        tag: "gtaxi-waypoint-alert",
        renotify: true
      });
      notif.onclick = () => {
        window.focus();
        window.open(nextUrl, "_blank", "noopener");
        notif.close();
      };
    } catch (err) {}
  }
}

// =========================================================
// 逐步問答式導航邏輯（雙向起點對等＋上一頁＋自動圍欄觸發）
// =========================================================
let currentWizardState = { step: 1, catKey: null, cameFromStep2: false };

const WIZARD_DATA = {
  airport: {
    needRegion: true,
    question: "去香港國際機場：你而家喺邊區出發？",
    sub: "新界東必須經城門隧道（嚴禁尖山），新界西直接行屯赤隧道",
    choices: [
      { title: "🟠 我喺【新界東】出發去機場", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", resultKey: "airport_east" },
      { title: "🟢 我喺【新界西】出發去機場", sub: "屯門 / 元朗 / 天水圍 / 深井", resultKey: "airport_west" }
    ]
  },
  hzmb: {
    needRegion: true,
    question: "去港珠澳大橋：你而家喺邊區出發？",
    sub: "揀啱出發區，避免誤入九龍或青衣南面禁區",
    choices: [
      { title: "🟠 我喺【新界東】出發去大橋", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", resultKey: "hzmb_east" },
      { title: "🟢 我喺【新界西】出發去大橋", sub: "屯門 / 元朗 / 天水圍", resultKey: "hzmb_west" }
    ]
  },
  disney: {
    needRegion: true,
    question: "去迪士尼樂園：你而家喺邊區出發？",
    sub: "新界東必須經城門隧道，新界西直接行屯赤隧道",
    choices: [
      { title: "🟠 我喺【新界東】出發去迪士尼", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", resultKey: "disney_east" },
      { title: "🟢 我喺【新界西】出發去迪士尼", sub: "屯門 / 元朗 / 天水圍", resultKey: "disney_west" }
    ]
  },
  tsingyi: {
    needRegion: true,
    question: "去青衣機鐵站：你而家喺邊區出發？",
    sub: "只限由北面青荃橋或青衣北岸公路入青敬路",
    choices: [
      { title: "🟠 我喺【新界東】出發去青衣站", sub: "沙田 / 大埔 / 北區（經城門＋青荃橋）", resultKey: "tsingyi_east" },
      { title: "🟢 我喺【新界西】出發去青衣站", sub: "屯門 / 元朗 / 天水圍（經汀九橋＋青衣北岸）", resultKey: "tsingyi_west" }
    ]
  },
  tsuenwan: {
    needRegion: true,
    question: "去荃灣站：你而家喺邊區出發？",
    sub: "只限西樓角路指定綠的站落客",
    choices: [
      { title: "🟠 我喺【新界東】出發去荃灣站", sub: "沙田 / 大埔 / 北區（必須經城門隧道）", resultKey: "tsuenwan_east" },
      { title: "🟢 我喺【新界西】出發去荃灣站", sub: "屯門 / 元朗 / 深井（屯門公路直落）", resultKey: "tsuenwan_west" }
    ]
  },
  from_hubs: {
    needRegion: true,
    question: "你而家喺邊個位置接單出發？",
    sub: "由樞紐／邊緣站出發去新界，先跟出口走廊再搜乘客目的地",
    choices: [
      { title: "🏥 起點：將軍澳醫院 / 坑口站 ➔ 去新界各區", sub: "必先經影業路＋清水灣道出西貢（嚴禁將隧／九龍）", resultKey: "from_tko" },
      { title: "✈️ 起點：機場 / 迪士尼 / 大橋 ➔ 去【新界東】", sub: "經青馬＋汀九橋＋城門隧道（嚴禁尖山／獅隧）", resultKey: "from_airport_east" },
      { title: "✈️ 起點：機場 / 迪士尼 / 大橋 ➔ 去【新界西】", sub: "經屯門赤鱲角隧道直入屯門／元朗（$0 免費）", resultKey: "from_airport_west" },
      { title: "🚇 起點：青衣機鐵站 / 荃灣站 ➔ 去【新界東】", sub: "經青荃橋／象鼻山路入城門隧道（禁入葵涌道／長青）", resultKey: "from_tw_ty_east" },
      { title: "🚇 起點：青衣機鐵站 / 荃灣站 ➔ 去【新界西】", sub: "經青衣北岸公路／青山公路上屯門公路", resultKey: "from_tw_ty_west" }
    ]
  },
  tko: { needRegion: false, resultKey: "tko_all" },
  borders: { needRegion: false, resultKey: "borders_all" },
  hospitals: { needRegion: false, resultKey: "hospitals_all" }
};

const ROUTE_RESULTS = {
  airport_east: {
    title: "✈️ 新界東 ➔ 香港國際機場",
    alert: "⚠️ 嚴禁行尖山隧道／獅子山隧道！先按【第 1 步】入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道（按下即啟動到達自動提醒）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過隧道後 ➔ 直達機場落客區", sub: "自動順行象鼻山＋汀九橋＋青馬大橋", dest: "香港國際機場一號客運大樓落客區", color: "btn-green", badge: "②" }
    ]
  },
  airport_west: {
    title: "✈️ 新界西 ➔ 香港國際機場",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道（隧道費 $0 免費，切勿誤收乘客隧道費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 香港國際機場落客區", sub: "建議開啟 Google Maps「避開收費道路」鎖行屯赤隧道", dest: "香港國際機場一號客運大樓落客區", color: "btn-green", badge: "➔" }
    ]
  },
  hzmb_east: {
    title: "🌉 新界東 ➔ 港珠澳大橋口岸",
    alert: "⚠️ 嚴禁行尖山隧道！先按【第 1 步】入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道（按下即啟動到達自動提醒）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過隧道後 ➔ 港珠澳大橋口岸", sub: "自動經青衣北岸＋青馬大橋＋順朗路直達", dest: "港珠澳大橋香港口岸的士落客區", color: "btn-green", badge: "②" }
    ]
  },
  hzmb_west: {
    title: "🌉 新界西 ➔ 港珠澳大橋口岸",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道＋順朗路（隧道費 $0 免費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 港珠澳大橋香港口岸", sub: "建議開啟「避開收費道路」鎖行免費屯赤隧道", dest: "港珠澳大橋香港口岸的士落客區", color: "btn-green", badge: "➔" }
    ]
  },
  disney_east: {
    title: "🎢 新界東 ➔ 香港迪士尼樂園",
    alert: "⚠️ 嚴禁行尖山隧道！先按【第 1 步】入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道（按下即啟動到達自動提醒）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過隧道後 ➔ 迪士尼樂園", sub: "自動經汀九橋＋青馬大橋直達幻想道交匯處", dest: "香港迪士尼樂園的士站", color: "btn-purple", badge: "②" }
    ]
  },
  disney_west: {
    title: "🎢 新界西 ➔ 香港迪士尼樂園",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道＋北大嶼山公路（隧道費 $0 免費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 香港迪士尼樂園的士站", sub: "建議開啟「避開收費道路」鎖行免費屯赤隧道", dest: "香港迪士尼樂園的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tsingyi_east: {
    title: "🚇 新界東 ➔ 青衣機鐵站",
    alert: "⚠️ 嚴禁行青衣南面長青公路！必須跟足 ① ➔ ② ➔ ③ 經城門隧道及北面青荃橋入青敬路。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "防入尖山隧道（到達城門後自動提示第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過城門後 ➔ 青荃橋", sub: "鎖死由北面青荃橋入青衣（到達青荃橋後自動提示第 3 步）", dest: "青荃橋", color: "btn-orange", badge: "②", watchNextIndex: 2 },
      { label: "【第 3 步】過橋後 ➔ 青衣站青敬路的士站", sub: "只限青敬路指定綠的站上落客", dest: "青衣站青敬路的士站", color: "btn-purple", badge: "③" }
    ]
  },
  tsingyi_west: {
    title: "🚇 新界西 ➔ 青衣機鐵站",
    alert: "⚠️ 嚴禁行青衣南面長青公路！必須經汀九橋＋青衣北岸公路入青敬路指定站。",
    safe: false,
    buttons: [
      { label: "一撳直達 ➔ 青衣站青敬路的士站", sub: "留意路牌跟「青衣北岸公路」行，只限青敬路落客", dest: "青衣站青敬路的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tsuenwan_east: {
    title: "🚇 新界東 ➔ 荃灣站（西樓角路）",
    alert: "⚠️ 切勿誤入葵涌道！先過城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "防入尖山隧道（到達後自動提示第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過城門後 ➔ 荃灣站西樓角路", sub: "只限西樓角路指定綠的站上落客", dest: "荃灣站西樓角路的士站", color: "btn-purple", badge: "②" }
    ]
  },
  tsuenwan_west: {
    title: "🚇 新界西 ➔ 荃灣站（西樓角路）",
    alert: "✅ 沿屯門公路直落荃灣，只限西樓角路指定綠的站上落（切勿過界入葵涌道）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 荃灣站西樓角路的士站", sub: "屯門公路／青山公路直達指定落客區", dest: "荃灣站西樓角路的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tko_all: {
    title: "🏥 去將軍澳醫院 ＆ 坑口站（名成街）",
    alert: "🚨 最高危禁區邊緣！嚴禁行將軍澳隧道或經九龍！必須跟足 ① ➔ ② ➔ ③ 經「西貢 ➔ 清水灣道 ➔ 影業路」入去。",
    safe: false,
    buttons: [
      { label: "【第 1 步】無論邊區出發 ➔ 先去西貢市中心", sub: "到達西貢後自動提示接第 2 步（嚴禁九龍）", dest: "西貢市中心", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】到西貢後 ➔ 清水灣道＋影業路", sub: "到達影業路後自動提示接第 3 步（禁入寶琳）", dest: "影業路", color: "btn-orange", badge: "②", watchNextIndex: 2 },
      { label: "【第 3 步 A】到影業路後 ➔ 將軍澳醫院", sub: "由影業路轉入寶寧里直達醫院的士站", dest: "將軍澳醫院的士站", color: "btn-purple", badge: "③A" },
      { label: "【第 3 步 B】到影業路後 ➔ 坑口站名成街", sub: "只限名成街指定站上落客", dest: "坑口站名成街的士站", color: "btn-purple", badge: "③B" }
    ]
  },
  from_tko: {
    title: "🏥 起點：將軍澳醫院 / 坑口 ➔ 去新界各區",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！先按【第 1 步】出西貢，到達西貢市中心後會自動提示接【第 2 步】搜乘客地址。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 經影業路出西貢市中心", sub: "到達西貢後自動提示開地圖搜乘客地址", dest: "西貢市中心", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】到達西貢後 ➔ 開地圖搜乘客目的地", sub: "已出禁區！此時喺 Google Maps 直接輸入乘客新界地址即可", dest: "", color: "btn-green", badge: "②" }
    ]
  },
  from_airport_east: {
    title: "✈️ 起點：機場 / 迪士尼 / 大橋 ➔ 去新界東",
    alert: "⚠️ 嚴禁行尖山隧道或獅子山隧道！先按【第 1 步】返城門隧道，到達後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "到達城門隧道後自動提示開地圖搜乘客地址", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過隧道後 ➔ 開地圖搜乘客新界東地址", sub: "已過禁區分叉口！直接輸入沙田／大埔／北區目的地即可", dest: "", color: "btn-green", badge: "②" }
    ]
  },
  from_airport_west: {
    title: "✈️ 起點：機場 / 迪士尼 / 大橋 ➔ 去新界西",
    alert: "✅ 經屯門赤鱲角隧道（$0 免費）直入新界西！直接撳下面掣打開 Google Maps 輸入乘客地址即可。",
    safe: true,
    buttons: [
      { label: "一撳打開地圖 ➔ 輸入乘客新界西目的地", sub: "建議開「避開收費道路」鎖行免費屯赤隧道", dest: "", color: "btn-green", badge: "➔" }
    ]
  },
  from_tw_ty_east: {
    title: "🚇 起點：青衣站 / 荃灣站 ➔ 去新界東",
    alert: "⚠️ 切勿誤入葵涌道或青衣南面長青公路！先按【第 1 步】上城門隧道，到達後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "到達城門隧道後自動提示開地圖搜乘客地址", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過隧道後 ➔ 開地圖搜乘客新界東地址", sub: "已過禁區風險位，直接輸入沙田／大埔／北區地址即可", dest: "", color: "btn-green", badge: "②" }
    ]
  },
  from_tw_ty_west: {
    title: "🚇 起點：青衣站 / 荃灣站 ➔ 去新界西",
    alert: "✅ 青衣站經「青衣北岸公路＋汀九橋」；荃灣站經「青山公路」上屯門公路，直接撳掣搜乘客地址即可。",
    safe: true,
    buttons: [
      { label: "一撳打開地圖 ➔ 輸入乘客新界西目的地", sub: "留意青衣出發跟「青衣北岸公路」牌上汀九橋", dest: "", color: "btn-green", badge: "➔" }
    ]
  },
  borders_all: {
    title: "🛂 陸路口岸（新界許可區，一撳直達）",
    alert: "✅ 三大口岸均位於新界許可營業區內，直接撳下面掣導航即可，無需分段。",
    safe: true,
    buttons: [
      { label: "🌉 深圳灣口岸（的士落客區）", sub: "直接導航至深圳灣口岸", dest: "深圳灣口岸的士落客區", color: "btn-blue", badge: "➔" },
      { label: "🚇 福田口岸（落馬洲支線）", sub: "直接導航至落馬洲支線管制站", dest: "落馬洲支線管制站公共運輸交匯處", color: "btn-blue", badge: "➔" },
      { label: "🛂 新皇崗口岸（落馬洲管制站）", sub: "直接導航至落馬洲管制站", dest: "落馬洲管制站", color: "btn-blue", badge: "➔" }
    ]
  },
  hospitals_all: {
    title: "🏥 新界許可區內四大醫院（一撳直達）",
    alert: "✅ 下列四間醫院均在合法營運範圍內，直接撳制直達急症室／正門的士站。",
    safe: true,
    buttons: [
      { label: "🏥 威爾斯親王醫院（沙田）", sub: "直達住院主樓暨創傷中心（新大樓）的士站", dest: "威爾斯親王醫院住院主樓暨創傷中心的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 北區醫院（上水保健路）", sub: "直達北區醫院正門的士站", dest: "北區醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 屯門醫院（屯門青松觀路）", sub: "直達屯門醫院主座的士站", dest: "屯門醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 博愛醫院（元朗坳頭）", sub: "直達博愛醫院的士站", dest: "博愛醫院的士站", color: "btn-purple", badge: "➔" }
    ]
  }
};

function renderStep2(catKey) {
  stopWaypointTracker();
  const cat = WIZARD_DATA[catKey];
  if (!cat) return;

  currentWizardState = { step: 2, catKey, cameFromStep2: false };

  document.getElementById("wizard-step-1").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "none";
  document.getElementById("wizard-step-2").style.display = "block";

  document.getElementById("step2-question").textContent = cat.question;
  document.getElementById("step2-sub").textContent = cat.sub;

  const optionsContainer = document.getElementById("step2-options");
  optionsContainer.innerHTML = "";
  cat.choices.forEach((c) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.innerHTML = `<span class="choice-btn-title">${c.title}</span><span class="choice-btn-sub">${c.sub}</span>`;
    btn.addEventListener("click", () => showStep3(c.resultKey, true, true));
    optionsContainer.appendChild(btn);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function pickCategory(catKey) {
  const cat = WIZARD_DATA[catKey];
  if (!cat) return;

  if (!cat.needRegion) {
    showStep3(cat.resultKey, false, true);
    return;
  }

  try {
    if (window.history && window.history.pushState) {
      window.history.pushState({ step: 2, catKey }, "");
    }
  } catch (err) {}
  renderStep2(catKey);
}

function showStep3(resultKey, cameFromStep2, pushHistory) {
  stopWaypointTracker();
  const res = ROUTE_RESULTS[resultKey];
  if (!res) return;

  try {
    if (pushHistory && window.history && window.history.pushState) {
      window.history.pushState({ step: 3, resultKey, cameFromStep2, catKey: currentWizardState.catKey }, "");
    }
  } catch (err) {}

  currentWizardState = {
    step: 3,
    catKey: currentWizardState.catKey,
    cameFromStep2: Boolean(cameFromStep2)
  };

  document.getElementById("wizard-step-1").style.display = "none";
  document.getElementById("wizard-step-2").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "block";

  document.getElementById("step3-title").textContent = res.title;

  const alertBox = document.getElementById("step3-alert");
  alertBox.textContent = res.alert;
  alertBox.className = res.safe ? "route-alert-box safe-alert" : "route-alert-box";

  const btnContainer = document.getElementById("step3-buttons");
  btnContainer.innerHTML = "";
  res.buttons.forEach((b, idx) => {
    const a = document.createElement("a");
    a.className = `nav-btn ${b.color}`;
    if (idx === 1) a.id = "next-step-target-btn";
    a.href = b.dest
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.dest)}&travelmode=driving`
      : "https://www.google.com/maps/dir/?api=1&travelmode=driving";
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `
      <div class="btn-top"><span>${b.label}</span><span class="arrow">${b.badge}</span></div>
      <div class="btn-sub">${b.sub}</div>
    `;

    // 若此按鈕設有分水嶺自動追蹤，點擊彈去 Google Maps 時同步啟動 GPS 圍欄監測
    if (typeof b.watchNextIndex === "number" && res.buttons[b.watchNextIndex]) {
      a.addEventListener("click", () => {
        startWaypointTracker(b.dest, res.buttons[b.watchNextIndex]);
      });
    }

    btnContainer.appendChild(a);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackStep() {
  stopWaypointTracker();
  if (currentWizardState.step === 3 && currentWizardState.cameFromStep2 && currentWizardState.catKey) {
    renderStep2(currentWizardState.catKey);
  } else {
    resetWizard(false);
  }
}

function resetWizard(pushHistory) {
  stopWaypointTracker();
  try {
    if (pushHistory && window.history && window.history.pushState && currentWizardState.step !== 1) {
      window.history.pushState({ step: 1 }, "");
    }
  } catch (err) {}
  currentWizardState = { step: 1, catKey: null, cameFromStep2: false };
  document.getElementById("wizard-step-2").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "none";
  document.getElementById("wizard-step-1").style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("popstate", (e) => {
  const st = e.state;
  if (!st || st.step === 1) {
    resetWizard(false);
  } else if (st.step === 2 && st.catKey) {
    renderStep2(st.catKey);
  } else if (st.step === 3 && st.resultKey) {
    currentWizardState.catKey = st.catKey;
    showStep3(st.resultKey, st.cameFromStep2, false);
  }
});

let deferredPrompt;
(function checkInstallEnvironment() {
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isStandalone) return;
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isInApp = /WhatsApp|FBAN|FBAV|Instagram|Line|MicroMessenger/i.test(ua);
  const banner = document.getElementById("install-banner");
  if (!banner) return;
  if (isInApp) {
    banner.style.display = "block";
    document.getElementById("inapp-guide").style.display = "block";
  } else if (isIOS) {
    banner.style.display = "block";
    document.getElementById("ios-install-guide").style.display = "block";
  }
})();

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const banner = document.getElementById("install-banner");
  const btn = document.getElementById("android-install-btn");
  if (banner && btn) {
    banner.style.display = "block";
    btn.style.display = "block";
    btn.onclick = async () => {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      banner.style.display = "none";
    };
  }
});

function copyPageUrl(btn) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(window.location.href);
  }
  btn.textContent = "✅ 已複製！請打開 Safari 或 Chrome 貼上";
  setTimeout(() => { btn.textContent = "📋 一按複製此網址"; }, 3000);
}

const state = { luggage: 0, pet: 0, call: 0, tunnels: {} };

function changeCount(type, delta) {
  state[type] = Math.max(0, state[type] + delta);
  if (type === "call" && state.call > 1) state.call = 1;
  document.getElementById("val-" + type).textContent = state[type];
  renderCalc();
}

function toggleTunnel(key, fee, label) {
  const chip = document.getElementById("chip-" + key);
  if (state.tunnels[key]) {
    delete state.tunnels[key];
    chip.classList.remove("selected");
  } else {
    if (key.startsWith("shingmun")) {
      delete state.tunnels["shingmun-single"];
      delete state.tunnels["shingmun-round"];
      document.getElementById("chip-shingmun-single").classList.remove("selected");
      document.getElementById("chip-shingmun-round").classList.remove("selected");
    }
    if (key.startsWith("tates")) {
      delete state.tunnels["tates-single"];
      delete state.tunnels["tates-round"];
      document.getElementById("chip-tates-single").classList.remove("selected");
      document.getElementById("chip-tates-round").classList.remove("selected");
    }
    state.tunnels[key] = { fee, label };
    chip.classList.add("selected");
  }
  renderCalc();
}

function renderCalc() {
  let total = 0;
  const parts = [];
  if (state.luggage > 0) { total += state.luggage * 6; parts.push(`行李 ${state.luggage} 件 ($${state.luggage * 6})`); }
  if (state.pet > 0) { total += state.pet * 5; parts.push(`動物 ${state.pet} 隻 ($${state.pet * 5})`); }
  if (state.call > 0) { total += 5; parts.push("電召 ($5)"); }
  Object.values(state.tunnels).forEach((t) => { total += t.fee; parts.push(t.label); });

  document.getElementById("calc-total").textContent = "HK$ " + total;
  document.getElementById("calc-breakdown").textContent = parts.length > 0 ? parts.join(" ＋ ") : "未選擇任何附加項目";
}

function resetCalc() {
  state.luggage = 0; state.pet = 0; state.call = 0; state.tunnels = {};
  ["luggage", "pet", "call"].forEach((k) => { document.getElementById("val-" + k).textContent = "0"; });
  document.querySelectorAll(".toggle-chip").forEach((c) => c.classList.remove("selected"));
  renderCalc();
}
