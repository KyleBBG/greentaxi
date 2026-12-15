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
// 分水嶺座標與「先授權 GPS / 通知、後跳轉 Google Maps」引擎
// =========================================================
const WAYPOINT_COORDS = {
  "城門隧道收費廣場": { lat: 22.3822, lng: 114.1485, radius: 650 },
  "青荃橋": { lat: 22.3635, lng: 114.1098, radius: 600 },
  "西貢市中心": { lat: 22.3818, lng: 114.2735, radius: 700 },
  "影業路": { lat: 22.3185, lng: 114.2645, radius: 550 }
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

function buildMapsUrl(dest) {
  return dest
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`
    : "https://www.google.com/maps/dir/?api=1&travelmode=driving";
}

// 先完成位置與通知權限授權，啟動背景 GPS 監測後再打開 Google Maps
async function authorizeAndOpenMaps(btnObj, nextBtnObj) {
  stopWaypointTracker();
  const target = WAYPOINT_COORDS[btnObj.dest];
  const mapsUrl = buildMapsUrl(btnObj.dest);
  const alertBox = document.getElementById("step3-alert");

  if (!target || !("geolocation" in navigator)) {
    window.open(mapsUrl, "_blank", "noopener");
    return;
  }

  if (alertBox) {
    alertBox.className = "route-alert-box";
    alertBox.innerHTML = `⏳ <strong>正在確認 GPS 同通知權限...</strong>如畫面彈出權限提示，請先按「允許」。`;
  }

  // 1. 先請求通知權限（等待用家確認或已有結果先繼續）
  if ("Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (err) {}
  }

  // 2. 先請求一次 GPS 定位確認位置權限已開啟，再掛上持續監測
  await new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve(true),
      () => resolve(false),
      { enableHighAccuracy: true, timeout: 4000 }
    );
  });

  // 3. 啟動持續電子圍欄追蹤
  waypointWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      if (waypointAlertTriggered) return;
      const dist = getDistanceMeters(pos.coords.latitude, pos.coords.longitude, target.lat, target.lng);
      if (dist <= target.radius) {
        waypointAlertTriggered = true;
        triggerNextStepAlert(btnObj.dest, nextBtnObj);
      }
    },
    null,
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
  );

  // 4. 授權完成，更新提示並自動打開 Google Maps（附後備手動掣防 iOS 擋彈窗）
  if (alertBox) {
    alertBox.innerHTML = `📡 <strong>背景 GPS 監測已啟動：</strong>駛近「${btnObj.dest}」時會自動提醒接下一步。<br/><a href="${mapsUrl}" target="_blank" rel="noopener" style="color:#fde68a; text-decoration:underline; display:inline-block; margin-top:6px;">👉 如未自動跳去 Google Maps，按此開啟</a>`;
  }

  window.open(mapsUrl, "_blank", "noopener");
}

function triggerNextStepAlert(checkpointName, nextBtn) {
  if ("vibrate" in navigator) {
    navigator.vibrate([300, 150, 300, 150, 400]);
  }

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

  if ("Notification" in window && Notification.permission === "granted" && nextBtn) {
    const nextUrl = buildMapsUrl(nextBtn.dest);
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
// 雙向起點導航結構（from_hubs vs to_hubs）
// =========================================================
let navHistoryStack = [];

const MODE_MENUS = {
  from_hubs: {
    badge: "第 2 步（起點喺樞紐 / 邊緣站）",
    question: "你而家喺邊個位置接單出發？",
    sub: "揀你架車身處嘅位置同要去新界東定新界西",
    options: [
      { title: "🏥 將軍澳醫院 / 坑口站 ➔ 去新界各區", sub: "必先經影業路＋清水灣道出西貢（嚴禁將隧／九龍）", nextType: "result", key: "from_tko" },
      { title: "✈️ 機場 / 迪士尼 / 大橋 ➔ 去【新界東】", sub: "沙田 / 馬鞍山 / 大埔 / 北區（經城門隧道）", nextType: "result", key: "from_airport_east" },
      { title: "✈️ 機場 / 迪士尼 / 大橋 ➔ 去【新界西】", sub: "屯門 / 元朗 / 天水圍（經免費屯赤隧道）", nextType: "result", key: "from_airport_west" },
      { title: "🚇 青衣機鐵站 / 荃灣站 ➔ 去【新界東】", sub: "經青荃橋／象鼻山路入城門隧道（禁葵涌道／長青）", nextType: "result", key: "from_tw_ty_east" },
      { title: "🚇 青衣機鐵站 / 荃灣站 ➔ 去【新界西】", sub: "經青衣北岸公路／青山公路上屯門公路", nextType: "result", key: "from_tw_ty_west" }
    ]
  },
  to_hubs: {
    badge: "第 2 步（起點喺新界各區）",
    question: "乘客要去邊個目的地？",
    sub: "揀選目的地，系統自動幫你避開市區禁區",
    options: [
      { title: "✈️ 去：香港國際機場", sub: "分新界東（城門隧道）或新界西（屯赤隧道）", nextType: "submenu", key: "sub_airport" },
      { title: "🌉 去：港珠澳大橋香港口岸", sub: "分新界東（城門＋青馬）或新界西（屯赤＋順朗路）", nextType: "submenu", key: "sub_hzmb" },
      { title: "🎢 去：香港迪士尼樂園", sub: "分新界東（城門隧道）或新界西（屯赤隧道）", nextType: "submenu", key: "sub_disney" },
      { title: "🏥 去：將軍澳醫院 / 坑口站（名成街）", sub: "無論新界東/西，必經西貢＋清水灣道＋影業路", nextType: "result", key: "tko_all" },
      { title: "🚇 去：青衣機鐵站（青敬路）", sub: "只限北面青荃橋或青衣北岸公路出入", nextType: "submenu", key: "sub_tsingyi" },
      { title: "🚇 去：荃灣站（西樓角路）", sub: "只限西樓角路指定綠的站落客", nextType: "submenu", key: "sub_tsuenwan" },
      { title: "🛂 去：深圳灣 / 福田 / 皇崗口岸", sub: "新界許可區內，一撳直達", nextType: "result", key: "borders_all" },
      { title: "🏥 去：新界區內四大醫院", sub: "威爾斯 / 北區 / 屯門 / 博愛醫院", nextType: "result", key: "hospitals_all" }
    ]
  },
  sub_airport: {
    badge: "第 3 步（揀出發區域）",
    question: "去機場：你而家喺新界東定新界西？",
    sub: "新界東必須經城門隧道（嚴禁尖山），新界西直接行屯赤隧道",
    options: [
      { title: "🟠 我喺【新界東】出發去機場", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", nextType: "result", key: "airport_east" },
      { title: "🟢 我喺【新界西】出發去機場", sub: "屯門 / 元朗 / 天水圍 / 深井", nextType: "result", key: "airport_west" }
    ]
  },
  sub_hzmb: {
    badge: "第 3 步（揀出發區域）",
    question: "去港珠澳大橋：你而家喺新界東定新界西？",
    sub: "揀啱出發區，避免誤入九龍或青衣南面禁區",
    options: [
      { title: "🟠 我喺【新界東】出發去大橋", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", nextType: "result", key: "hzmb_east" },
      { title: "🟢 我喺【新界西】出發去大橋", sub: "屯門 / 元朗 / 天水圍", nextType: "result", key: "hzmb_west" }
    ]
  },
  sub_disney: {
    badge: "第 3 步（揀出發區域）",
    question: "去迪士尼樂園：你而家喺新界東定新界西？",
    sub: "新界東必須經城門隧道，新界西直接行屯赤隧道",
    options: [
      { title: "🟠 我喺【新界東】出發去迪士尼", sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水", nextType: "result", key: "disney_east" },
      { title: "🟢 我喺【新界西】出發去迪士尼", sub: "屯門 / 元朗 / 天水圍", nextType: "result", key: "disney_west" }
    ]
  },
  sub_tsingyi: {
    badge: "第 3 步（揀出發區域）",
    question: "去青衣機鐵站：你而家喺新界東定新界西？",
    sub: "只限由北面青荃橋或青衣北岸公路入青敬路",
    options: [
      { title: "🟠 我喺【新界東】出發去青衣站", sub: "沙田 / 大埔 / 北區（經城門＋青荃橋）", nextType: "result", key: "tsingyi_east" },
      { title: "🟢 我喺【新界西】出發去青衣站", sub: "屯門 / 元朗 / 天水圍（經汀九橋＋青衣北岸）", nextType: "result", key: "tsingyi_west" }
    ]
  },
  sub_tsuenwan: {
    badge: "第 3 步（揀出發區域）",
    question: "去荃灣站：你而家喺新界東定新界西？",
    sub: "只限西樓角路指定綠的站落客",
    options: [
      { title: "🟠 我喺【新界東】出發去荃灣站", sub: "沙田 / 大埔 / 北區（必須經城門隧道）", nextType: "result", key: "tsuenwan_east" },
      { title: "🟢 我喺【新界西】出發去荃灣站", sub: "屯門 / 元朗 / 深井（屯門公路直落）", nextType: "result", key: "tsuenwan_west" }
    ]
  }
};

const ROUTE_RESULTS = {
  airport_east: {
    title: "✈️ 新界東 ➔ 香港國際機場",
    alert: "⚠️ 嚴禁行尖山隧道／獅子山隧道！先按【第 1 步】授權定位並入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "先授權 GPS 並鎖死行城門隧道（到達後自動提醒第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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
    alert: "⚠️ 嚴禁行尖山隧道！先按【第 1 步】授權定位並入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "先授權 GPS 並鎖死行城門隧道（到達後自動提醒第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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
    alert: "⚠️ 嚴禁行尖山隧道！先按【第 1 步】授權定位並入城門隧道，到達收費廣場後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "先授權 GPS 並鎖死行城門隧道（到達後自動提醒第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "先授權 GPS 並防入尖山隧道（到達城門後提醒第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】過城門後 ➔ 青荃橋", sub: "鎖死由北面青荃橋入青衣（到達青荃橋後提醒第 3 步）", dest: "青荃橋", color: "btn-orange", badge: "②", watchNextIndex: 2 },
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
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "先授權 GPS 並防入尖山隧道（到達後提醒第 2 步）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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
      { label: "【第 1 步】無論邊區出發 ➔ 先去西貢市中心", sub: "先授權 GPS 並經西沙路入西貢（到達後提醒第 2 步）", dest: "西貢市中心", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】到西貢後 ➔ 清水灣道＋影業路", sub: "到達影業路後自動提醒接第 3 步（禁入寶琳）", dest: "影業路", color: "btn-orange", badge: "②", watchNextIndex: 2 },
      { label: "【第 3 步 A】到影業路後 ➔ 將軍澳醫院", sub: "由影業路轉入寶寧里直達醫院的士站", dest: "將軍澳醫院的士站", color: "btn-purple", badge: "③A" },
      { label: "【第 3 步 B】到影業路後 ➔ 坑口站名成街", sub: "只限名成街指定站上落客", dest: "坑口站名成街的士站", color: "btn-purple", badge: "③B" }
    ]
  },
  from_tko: {
    title: "🏥 起點：將軍澳醫院 / 坑口 ➔ 去新界各區",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！先按【第 1 步】授權定位並出西貢，到達西貢市中心後會自動提示接【第 2 步】搜乘客地址。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 經影業路出西貢市中心", sub: "先授權 GPS，到達西貢後自動提醒搜乘客地址", dest: "西貢市中心", color: "btn-orange", badge: "①", watchNextIndex: 1 },
      { label: "【第 2 步】到達西貢後 ➔ 開地圖搜乘客目的地", sub: "已出禁區！此時喺 Google Maps 直接輸入乘客新界地址即可", dest: "", color: "btn-green", badge: "②" }
    ]
  },
  from_airport_east: {
    title: "✈️ 起點：機場 / 迪士尼 / 大橋 ➔ 去新界東",
    alert: "⚠️ 嚴禁行尖山隧道或獅子山隧道！先按【第 1 步】授權定位並返城門隧道，到達後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "先授權 GPS，到達城門隧道後自動提醒搜乘客地址", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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
    alert: "⚠️ 切勿誤入葵涌道或青衣南面長青公路！先按【第 1 步】授權定位並上城門隧道，到達後會自動提示接【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "先授權 GPS，到達城門隧道後自動提醒搜乘客地址", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①", watchNextIndex: 1 },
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

function renderMenu(menuKey, pushStack) {
  stopWaypointTracker();
  const menu = MODE_MENUS[menuKey];
  if (!menu) return;

  if (pushStack) {
    navHistoryStack.push({ type: "menu", key: menuKey });
    try {
      if (window.history && window.history.pushState) {
        window.history.pushState({ stackLen: navHistoryStack.length }, "");
      }
    } catch (err) {}
  }

  document.getElementById("wizard-step-1").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "none";
  document.getElementById("wizard-step-2").style.display = "block";

  document.getElementById("step2-badge").textContent = menu.badge;
  document.getElementById("step2-question").textContent = menu.question;
  document.getElementById("step2-sub").textContent = menu.sub;

  const optionsContainer = document.getElementById("step2-options");
  optionsContainer.innerHTML = "";
  menu.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.innerHTML = `<span class="choice-btn-title">${opt.title}</span><span class="choice-btn-sub">${opt.sub}</span>`;
    btn.addEventListener("click", () => {
      if (opt.nextType === "submenu") {
        renderMenu(opt.key, true);
      } else {
        renderResult(opt.key, true);
      }
    });
    optionsContainer.appendChild(btn);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectStartMode(modeKey) {
  navHistoryStack = [];
  renderMenu(modeKey, true);
}

function renderResult(resultKey, pushStack) {
  stopWaypointTracker();
  const res = ROUTE_RESULTS[resultKey];
  if (!res) return;

  if (pushStack) {
    navHistoryStack.push({ type: "result", key: resultKey });
    try {
      if (window.history && window.history.pushState) {
        window.history.pushState({ stackLen: navHistoryStack.length }, "");
      }
    } catch (err) {}
  }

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
    // 若此按鈕需要「先授權 GPS/通知、後跳轉 Google Maps」，使用 button 控管順序
    if (typeof b.watchNextIndex === "number" && res.buttons[b.watchNextIndex]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nav-btn ${b.color}`;
      btn.innerHTML = `
        <div class="btn-top"><span>${b.label}</span><span class="arrow">${b.badge}</span></div>
        <div class="btn-sub">${b.sub}</div>
      `;
      btn.addEventListener("click", () => {
        authorizeAndOpenMaps(b, res.buttons[b.watchNextIndex]);
      });
      btnContainer.appendChild(btn);
    } else {
      const a = document.createElement("a");
      a.className = `nav-btn ${b.color}`;
      if (idx === 1) a.id = "next-step-target-btn";
      a.href = buildMapsUrl(b.dest);
      a.target = "_blank";
      a.rel = "noopener";
      a.innerHTML = `
        <div class="btn-top"><span>${b.label}</span><span class="arrow">${b.badge}</span></div>
        <div class="btn-sub">${b.sub}</div>
      `;
      btnContainer.appendChild(a);
    }
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackStep() {
  stopWaypointTracker();
  navHistoryStack.pop();
  if (navHistoryStack.length === 0) {
    resetWizard(false);
    return;
  }
  const prev = navHistoryStack[navHistoryStack.length - 1];
  if (prev.type === "menu") {
    renderMenu(prev.key, false);
  } else {
    renderResult(prev.key, false);
  }
}

function resetWizard(pushHistory) {
  stopWaypointTracker();
  navHistoryStack = [];
  try {
    if (pushHistory && window.history && window.history.pushState) {
      window.history.pushState({ stackLen: 0 }, "");
    }
  } catch (err) {}
  document.getElementById("wizard-step-2").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "none";
  document.getElementById("wizard-step-1").style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("popstate", () => {
  if (navHistoryStack.length > 0) {
    navHistoryStack.pop();
    if (navHistoryStack.length === 0) {
      resetWizard(false);
    } else {
      const prev = navHistoryStack[navHistoryStack.length - 1];
      if (prev.type === "menu") renderMenu(prev.key, false);
      else renderResult(prev.key, false);
    }
  } else {
    resetWizard(false);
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
