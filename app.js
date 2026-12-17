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

// =========================================================
// 自動注入：危險句放大另起一行 + 第 2/3 步按鈕分色樣式
// （自動適配深色 / 淺色主題）
// =========================================================
(function injectDynamicStyles() {
  if (document.getElementById("gtaxi-dynamic-styles")) return;
  const style = document.createElement("style");
  style.id = "gtaxi-dynamic-styles";
  style.textContent = `
    .danger-line {
      display: block;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed rgba(252, 165, 165, 0.45);
      font-size: 1.12em;
      font-weight: 700;
      line-height: 1.45;
      color: #fde047;
    }
    html[data-theme="light"] .danger-line {
      color: #b91c1c;
      border-top-color: rgba(185, 28, 28, 0.35);
    }

    .choice-btn.cat-green  { border-left: 6px solid #10b981; background-color: rgba(16, 185, 129, 0.08); }
    .choice-btn.cat-orange { border-left: 6px solid #f59e0b; background-color: rgba(245, 158, 11, 0.08); }
    .choice-btn.cat-blue   { border-left: 6px solid #3b82f6; background-color: rgba(59, 130, 246, 0.08); }
    .choice-btn.cat-purple { border-left: 6px solid #a855f7; background-color: rgba(168, 85, 247, 0.08); }

    html[data-theme="light"] .choice-btn.cat-green  { background-color: rgba(16, 185, 129, 0.07); }
    html[data-theme="light"] .choice-btn.cat-orange { background-color: rgba(245, 158, 11, 0.08); }
    html[data-theme="light"] .choice-btn.cat-blue   { background-color: rgba(59, 130, 246, 0.07); }
    html[data-theme="light"] .choice-btn.cat-purple { background-color: rgba(168, 85, 247, 0.07); }
  `;
  document.head.appendChild(style);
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
// 分水嶺／中途站／口岸座標集中管理
// （支援 { lat, lng } 物件或 Plus Code 字串）
// =========================================================
const WAYPOINT_COORDS = {
  "城門隧道": { lat: 22.381507, lng: 114.138449, radius: 650 },
  "城門隧道_新界東去": { lat: 22.381343, lng: 114.138272, radius: 650 },
  "火炭新界環迴公路": { lat: 22.401138, lng: 114.203534, radius: 750 },
  "馬鞍山西沙路": { lat: 22.418663, lng: 114.266093, radius: 700 },
  "橋下路": { lat: 22.409239, lng: 114.213912, radius: 700 },
  "青荃橋": { lat: 22.3635, lng: 114.1098, radius: 600 },
  "西貢市中心": { lat: 22.3818, lng: 114.2735, radius: 700 },
  "影業路": { lat: 22.3185, lng: 114.2645, radius: 550 },
  "望后石屯門至赤鱲角連接路_南行入口": { lat: 22.365827, lng: 113.947563, radius: 650 },
  "望后石屯門至赤鱲角連接路": { lat: 22.365974, lng: 113.947414, radius: 650 },
  "屯門赤鱲角隧道屯門收費廣場": { lat: 22.372660, lng: 113.952147, radius: 650 },
  "屯門赤鱲角隧道赤鱲角出口": { lat: 22.3235, lng: 113.9438, radius: 750 },
  "青衣北岸公路": { lat: 22.360248, lng: 114.094023, radius: 650 },
  "新界環迴公路": { lat: 22.364914, lng: 114.044216, radius: 700 },
  "新界環迴公路_去荃灣": { lat: 22.365042, lng: 114.044175, radius: 700 },
  "屯門公路深井交匯處": { lat: 22.3682, lng: 114.0605, radius: 700 },
  "威爾斯_馬場段中途站": { lat: 22.3997555, lng: 114.2040051, radius: 650 },
  "沙田新界環迴公路_馬場掉頭": { lat: 22.398030, lng: 114.201728, radius: 650 },
  "威爾斯醫院_的士站": { lat: 22.3788502, lng: 114.2014147, radius: 600 },

  // === 陸路口岸 ===
  "上水站C出口": { lat: 22.502058, lng: 114.126337, radius: 500 },
  "香園圍管制站": "H522+4P 打鼓嶺",
  "深圳灣公路大橋": { lat: 22.456292, lng: 113.970993, radius: 500 },
  "落馬洲支線管制站公共運輸交匯處": "G388+5R 落馬洲",
  "落馬洲管制站_中途點": { lat: 22.501957, lng: 114.08135, radius: 500 },
  "落馬洲管制站": "G35G+66 落馬洲"
};

function resolveCoord(keyOrPlace) {
  if (!keyOrPlace) return "";
  const wp = WAYPOINT_COORDS[keyOrPlace];
  if (typeof wp === "string" && wp.trim()) {
    return wp.trim();
  }
  if (wp && typeof wp.lat === "number" && typeof wp.lng === "number") {
    return `${wp.lat},${wp.lng}`;
  }
  return keyOrPlace;
}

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

function buildMapsUrl(dest, waypoints = []) {
  if (!dest) {
    return "https://www.google.com/maps/dir/?api=1&travelmode=driving";
  }
  const resolvedDest = resolveCoord(dest);
  let url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(resolvedDest)}&travelmode=driving`;
  if (Array.isArray(waypoints) && waypoints.length > 0) {
    const resolvedWaypoints = waypoints.map((w) => resolveCoord(w)).filter(Boolean);
    if (resolvedWaypoints.length > 0) {
      url += `&waypoints=${encodeURIComponent(resolvedWaypoints.join("|"))}`;
    }
  }
  return url;
}

function formatAlertHtml(text) {
  if (!text) return "";
  const markers = ["⚠️ 塞車時", "⚠️ 塞車提示：", "⚠️ 繁忙時間"];
  for (const m of markers) {
    const idx = text.indexOf(m);
    if (idx > 0) {
      const mainPart = text.slice(0, idx).trim();
      const dangerPart = text.slice(idx).trim();
      return `<span>${mainPart}</span><span class="danger-line">${dangerPart}</span>`;
    }
  }
  return text;
}

function startWaypointTrackerNonBlocking(checkpointName, nextBtnObj, nextBtnDomId) {
  stopWaypointTracker();
  const target = WAYPOINT_COORDS[checkpointName];
  if (!target || typeof target.lat !== "number" || typeof target.lng !== "number" || !("geolocation" in navigator)) return;

  if ("Notification" in window && Notification.permission === "default") {
    try {
      Notification.requestPermission();
    } catch (err) {}
  }

  const alertBox = document.getElementById("step3-alert");
  if (alertBox) {
    alertBox.className = "route-alert-box";
    alertBox.innerHTML = `📡 <strong>GPS 監測已啟動：</strong>駛近檢查點時會自動提醒接下一步（過咗位切換返網頁按下一粒掣即可）。`;
  }

  waypointWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      if (waypointAlertTriggered) return;
      const dist = getDistanceMeters(pos.coords.latitude, pos.coords.longitude, target.lat, target.lng);
      if (dist <= target.radius) {
        waypointAlertTriggered = true;
        triggerNextStepAlert(checkpointName, nextBtnObj, nextBtnDomId);
      }
    },
    null,
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
  );
}

function triggerNextStepAlert(checkpointName, nextBtn, nextBtnDomId) {
  if ("vibrate" in navigator) {
    navigator.vibrate([300, 150, 300, 150, 400]);
  }

  const alertBox = document.getElementById("step3-alert");
  if (alertBox) {
    alertBox.className = "route-alert-box safe-alert";
    alertBox.innerHTML = `✅ <strong>已到達檢查點！</strong>請即按下面高亮按鈕開啟下一步導航：`;
  }

  const nextEl = document.getElementById(nextBtnDomId);
  if (nextEl) {
    nextEl.style.border = "3px solid #fbbf24";
    nextEl.style.transform = "scale(1.02)";
    nextEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if ("Notification" in window && Notification.permission === "granted" && nextBtn) {
    const nextUrl = buildMapsUrl(nextBtn.dest, nextBtn.waypoints);
    try {
      const notif = new Notification("🚖 已到達檢查點！", {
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
// 雙向起點導航結構（支援 Refresh / 切去 Google Maps 後自動還原進度）
// =========================================================
const NAV_STORAGE_KEY = "gtaxi_nav_stack";
let navHistoryStack = [];

function saveNavState() {
  try {
    sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(navHistoryStack));
  } catch (err) {}
}

const MODE_MENUS = {
  from_hubs: {
    badge: "第 2 步（起點喺樞紐 / 醫院 / 邊緣站）",
    question: "你而家喺邊個位置接單出發？",
    sub: "揀你架車身處嘅位置同要去【新界西】、【新界東】定【北區】",
    options: [
      { title: "✈️ 機場 / 大橋 / 迪士尼 ➔ 去【新界西】", sub: "屯門 / 元朗 / 天水圍（先鎖行免費屯赤隧道出望后石連接路）", nextType: "result", key: "from_airport_west", colorClass: "cat-green" },
      { title: "✈️ 機場 / 大橋 / 迪士尼 ➔ 去【新界東】", sub: "沙田 / 馬鞍山 / 大埔（經城門隧道＋火炭環迴公路）", nextType: "result", key: "from_airport_east", colorClass: "cat-orange" },
      { title: "✈️ 機場 / 大橋 / 迪士尼 ➔ 去【北區】", sub: "上水 / 粉嶺（經免費屯赤隧道＋元朗／新田公路北上）", nextType: "result", key: "from_airport_north", colorClass: "cat-blue" },
      { title: "🏥 威爾斯親王醫院 ➔ 去【新界西】", sub: "屯門 / 元朗 / 天水圍（鎖馬場段＋城門隧道，唔行大欖請走屯公）", nextType: "result", key: "from_wales_west", colorClass: "cat-green" },
      { title: "🏥 威爾斯親王醫院 ➔ 去【新界東】", sub: "沙田 / 馬鞍山 / 大埔（直接搜目的地）", nextType: "result", key: "from_wales_east", colorClass: "cat-orange" },
      { title: "🏥 威爾斯親王醫院 ➔ 去【北區】", sub: "上水 / 粉嶺（沿吐露港公路 ➔ 粉嶺公路直接搜目的地）", nextType: "result", key: "from_wales_north", colorClass: "cat-blue" },
      { title: "🚇 起點：青衣機鐵站 ➔ 去【新界西】", sub: "先經青衣北岸公路，過橋後搜新界西地址", nextType: "result", key: "from_tsingyi_west", colorClass: "cat-green" },
      { title: "🚇 起點：荃灣站（西樓角路） ➔ 去【新界西】", sub: "先鎖新界環迴公路，過後搜新界西地址", nextType: "result", key: "from_tsuenwan_west", colorClass: "cat-green" },
      { title: "🚇 起點：青衣站 / 荃灣站 ➔ 去【新界東】", sub: "經城門隧道往沙田／馬鞍山／大埔（禁葵涌道／長青）", nextType: "result", key: "from_tw_ty_east", colorClass: "cat-orange" },
      { title: "🚇 起點：青衣站 / 荃灣站 ➔ 去【北區】", sub: "經城門隧道＋吐露港公路往上水／粉嶺", nextType: "result", key: "from_tw_ty_north", colorClass: "cat-blue" },
      { title: "🏥 將軍澳醫院 / 坑口站 ➔ 去新界各區", sub: "經馬鞍山西沙路 ➔ 橋下路，再搜新界西／新界東／北區地址", nextType: "result", key: "from_tko", colorClass: "cat-purple" }
    ]
  },
  to_hubs: {
    badge: "第 2 步（起點喺新界各區）",
    question: "乘客要去邊個目的地？",
    sub: "揀選目的地並分【新界西】、【新界東】或【北區】出發，一程過鎖死合法走廊",
    options: [
      { title: "✈️ 去：香港國際機場", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_airport", colorClass: "cat-green" },
      { title: "🌉 去：港珠澳大橋香港口岸", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_hzmb", colorClass: "cat-green" },
      { title: "🎢 去：香港迪士尼樂園", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_disney", colorClass: "cat-green" },
      { title: "🏥 去：威爾斯親王醫院（沙田）", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_wales", colorClass: "cat-purple" },
      { title: "🏥 去：將軍澳醫院 / 坑口站（名成街）", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_tko", colorClass: "cat-purple" },
      { title: "🚇 去：青衣機鐵站（青敬路）", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_tsingyi", colorClass: "cat-orange" },
      { title: "🚇 去：荃灣站（西樓角路）", sub: "分【新界西】、【新界東】或【北區】出發，一程過直達", nextType: "submenu", key: "sub_tsuenwan", colorClass: "cat-orange" },
      { title: "🛂 去：深圳灣 / 福田 / 落馬洲（新皇崗）/ 香園圍（蓮塘）/ 羅湖", sub: "分【新界西】、【新界東】或【北區】出發前往各口岸", nextType: "submenu", key: "sub_borders", colorClass: "cat-blue" },
      { title: "🏥 去：新界區內三大醫院", sub: "分【新界西】、【新界東】或【北區】出發前往北區／屯門／博愛醫院", nextType: "submenu", key: "sub_hospitals", colorClass: "cat-purple" }
    ]
  },
  sub_airport: {
    badge: "第 3 步（揀出發區域）",
    question: "去機場：你而家喺邊區出發？",
    sub: "新界西及北區鎖望后石連接路走免費屯赤隧道，新界東鎖馬場掉頭＋城門隧道",
    options: [
      { title: "🟢 我喺【新界西】出發去機場", sub: "屯門 / 元朗 / 天水圍（鎖望后石連接路一程過直達）", nextType: "result", key: "airport_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去機場", sub: "沙田 / 馬鞍山 / 大埔（鎖馬場掉頭＋城門隧道一程過直達）", nextType: "result", key: "airport_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去機場", sub: "上水 / 粉嶺（經粉嶺／新田公路＋望后石連接路走屯赤隧道直達）", nextType: "result", key: "airport_north", colorClass: "cat-blue" }
    ]
  },
  sub_hzmb: {
    badge: "第 3 步（揀出發區域）",
    question: "去港珠澳大橋：你而家喺邊區出發？",
    sub: "新界西及北區鎖望后石連接路走免費屯赤隧道，新界東鎖馬場掉頭＋城門隧道",
    options: [
      { title: "🟢 我喺【新界西】出發去大橋", sub: "屯門 / 元朗 / 天水圍（鎖望后石連接路一程過直達）", nextType: "result", key: "hzmb_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去大橋", sub: "沙田 / 馬鞍山 / 大埔（鎖馬場掉頭＋城門隧道一程過直達）", nextType: "result", key: "hzmb_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去大橋", sub: "上水 / 粉嶺（經粉嶺／新田公路＋望后石連接路走屯赤隧道直達）", nextType: "result", key: "hzmb_north", colorClass: "cat-blue" }
    ]
  },
  sub_disney: {
    badge: "第 3 步（揀出發區域）",
    question: "去迪士尼樂園：你而家喺邊區出發？",
    sub: "新界西及北區鎖望后石連接路走免費屯赤隧道，新界東鎖馬場掉頭＋城門隧道",
    options: [
      { title: "🟢 我喺【新界西】出發去迪士尼", sub: "屯門 / 元朗 / 天水圍（鎖望后石連接路一程過直達）", nextType: "result", key: "disney_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去迪士尼", sub: "沙田 / 馬鞍山 / 大埔（鎖馬場掉頭＋城門隧道一程過直達）", nextType: "result", key: "disney_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去迪士尼", sub: "上水 / 粉嶺（經粉嶺／新田公路＋望后石連接路走屯赤隧道直達）", nextType: "result", key: "disney_north", colorClass: "cat-blue" }
    ]
  },
  sub_wales: {
    badge: "第 3 步（揀出發區域）",
    question: "去威爾斯親王醫院：你而家喺邊區出發？",
    sub: "新界西鎖城門隧道＋馬場掉頭，新界東及北區經吐露港直達",
    options: [
      { title: "🟢 我喺【新界西】出發去威爾斯", sub: "屯門 / 元朗 / 天水圍（鎖城門隧道＋馬場掉頭一程過直達）", nextType: "result", key: "wales_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去威爾斯", sub: "沙田 / 馬鞍山 / 大埔（一程過直達威爾斯）", nextType: "result", key: "wales_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去威爾斯", sub: "上水 / 粉嶺（沿粉嶺公路 ➔ 吐露港公路一程過直達）", nextType: "result", key: "wales_north", colorClass: "cat-blue" }
    ]
  },
  sub_tko: {
    badge: "第 3 步（揀出發區域）",
    question: "去將軍澳醫院 / 坑口站：你而家喺邊區出發？",
    sub: "嚴禁行將軍澳隧道或經九龍，一程過鎖定合法走廊直達",
    options: [
      { title: "🟢 我喺【新界西】出發去將軍澳 / 坑口", sub: "屯門 / 元朗 / 天水圍（鎖城門隧道＋西貢＋影業路一程過）", nextType: "result", key: "tko_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去將軍澳 / 坑口", sub: "沙田 / 馬鞍山 / 大埔（鎖西沙路＋西貢＋影業路一程過）", nextType: "result", key: "tko_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去將軍澳 / 坑口", sub: "上水 / 粉嶺（經吐露港入馬鞍山西沙路＋西貢＋影業路一程過）", nextType: "result", key: "tko_north", colorClass: "cat-blue" }
    ]
  },
  sub_tsingyi: {
    badge: "第 3 步（揀出發區域）",
    question: "去青衣機鐵站：你而家喺邊區出發？",
    sub: "一程過鎖定由北面青衣北岸公路或青荃橋入青敬路",
    options: [
      { title: "🟢 我喺【新界西】出發去青衣站", sub: "元朗 / 屯門 / 天水圍（鎖青衣北岸公路一程過直達）", nextType: "result", key: "tsingyi_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去青衣站", sub: "沙田 / 馬鞍山 / 大埔（鎖城門隧道＋青荃橋一程過直達）", nextType: "result", key: "tsingyi_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去青衣站", sub: "上水 / 粉嶺（經吐露港入城門隧道＋青荃橋一程過直達）", nextType: "result", key: "tsingyi_north", colorClass: "cat-blue" }
    ]
  },
  sub_tsuenwan: {
    badge: "第 3 步（揀出發區域）",
    question: "去荃灣站：你而家喺邊區出發？",
    sub: "只限西樓角路指定綠的站落客，一程過直達",
    options: [
      { title: "🟢 我喺【新界西】出發去荃灣站", sub: "元朗 / 屯門 / 天水圍（鎖新界環迴公路一程過直達西樓角路）", nextType: "result", key: "tsuenwan_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去荃灣站", sub: "沙田 / 馬鞍山 / 大埔（鎖城門隧道一程過直達西樓角路）", nextType: "result", key: "tsuenwan_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去荃灣站", sub: "上水 / 粉嶺（經吐露港入城門隧道一程過直達西樓角路）", nextType: "result", key: "tsuenwan_north", colorClass: "cat-blue" }
    ]
  },
  sub_borders: {
    badge: "第 3 步（揀出發區域）",
    question: "去陸路口岸：你而家喺邊區出發？",
    sub: "去羅湖請喺上水站的士站落客；其餘口岸均屬新界許可區",
    options: [
      { title: "🟢 我喺【新界西】出發去口岸", sub: "屯門 / 元朗 / 天水圍（經新界西走廊前往各口岸）", nextType: "result", key: "borders_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去口岸", sub: "沙田 / 馬鞍山 / 大埔（經新界東走廊前往各口岸）", nextType: "result", key: "borders_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去口岸", sub: "上水 / 粉嶺（區內及鄰近口岸直達）", nextType: "result", key: "borders_north", colorClass: "cat-blue" }
    ]
  },
  sub_hospitals: {
    badge: "第 3 步（揀出發區域）",
    question: "去新界區內三大醫院：你而家喺邊區出發？",
    sub: "涵蓋北區醫院、屯門醫院、博愛醫院，一程過直達",
    options: [
      { title: "🟢 我喺【新界西】出發去三大醫院", sub: "屯門 / 元朗 / 天水圍（直達屯門／博愛，順行往北區醫院）", nextType: "result", key: "hospitals_west", colorClass: "cat-green" },
      { title: "🟠 我喺【新界東】出發去三大醫院", sub: "沙田 / 馬鞍山 / 大埔（經吐露港往北區醫院，或往屯門／博愛）", nextType: "result", key: "hospitals_east", colorClass: "cat-orange" },
      { title: "🔵 我喺【北區】出發去三大醫院", sub: "上水 / 粉嶺（區內直達北區醫院，順行往博愛／屯門）", nextType: "result", key: "hospitals_north", colorClass: "cat-blue" }
    ]
  }
};

const ROUTE_RESULTS = {
  // === 新界西 / 新界東 / 北區 ➔ 機場（一程過直達）===
  airport_west: {
    title: "✈️ 新界西 ➔ 香港國際機場",
    alert: "✅ 全程 $0 免費隧道！已鎖定望后石屯門至赤鱲角連接路一程過直達機場一號客運大樓落客區。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 香港國際機場落客區",
        sub: "鎖望后石屯門至赤鱲角連接路直入一號客運大樓的士落客區",
        dest: "香港國際機場一號客運大樓落客區",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },
  airport_east: {
    title: "✈️ 新界東 ➔ 香港國際機場",
    alert: "⚠️ 嚴禁行尖山隧道、獅子山隧道或落火炭路！已鎖定馬場掉頭＋城門隧道一程過直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 香港國際機場落客區",
        sub: "鎖馬場掉頭＋城門隧道＋汀九橋＋青馬大橋直入機場落客區",
        dest: "香港國際機場一號客運大樓落客區",
        waypoints: ["沙田新界環迴公路_馬場掉頭", "城門隧道_新界東去"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },
  airport_north: {
    title: "✈️ 北區（上水 / 粉嶺） ➔ 香港國際機場",
    alert: "✅ 全程 $0 免費隧道！經「粉嶺公路 ➔ 新田公路 ➔ 元朗公路 ➔ 屯門公路」並鎖定望后石屯門至赤鱲角連接路直達。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 香港國際機場落客區",
        sub: "鎖望后石屯門至赤鱲角連接路走免費屯赤隧道直入機場",
        dest: "香港國際機場一號客運大樓落客區",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },

  // === 新界西 / 新界東 / 北區 ➔ 港珠澳大橋口岸（一程過直達）===
  hzmb_west: {
    title: "🌉 新界西 ➔ 港珠澳大橋口岸",
    alert: "✅ 全程 $0 免費隧道！已鎖定望后石屯門至赤鱲角連接路一程過直達港珠澳大橋香港口岸。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 港珠澳大橋香港口岸",
        sub: "鎖望后石屯門至赤鱲角連接路經順朗路直達口岸的士落客區",
        dest: "港珠澳大橋香港口岸的士落客區",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },
  hzmb_east: {
    title: "🌉 新界東 ➔ 港珠澳大橋口岸",
    alert: "⚠️ 嚴禁行尖山隧道、獅子山隧道或落火炭路！已鎖定馬場掉頭＋城門隧道一程過直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 港珠澳大橋香港口岸",
        sub: "鎖馬場掉頭＋城門隧道＋青馬大橋＋順朗路直達口岸的士落客區",
        dest: "港珠澳大橋香港口岸的士落客區",
        waypoints: ["沙田新界環迴公路_馬場掉頭", "城門隧道_新界東去"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },
  hzmb_north: {
    title: "🌉 北區（上水 / 粉嶺） ➔ 港珠澳大橋口岸",
    alert: "✅ 全程 $0 免費隧道！經「粉嶺公路 ➔ 新田公路 ➔ 元朗公路 ➔ 屯門公路」並鎖定望后石屯門至赤鱲角連接路直達。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 港珠澳大橋香港口岸",
        sub: "鎖望后石屯門至赤鱲角連接路走免費屯赤隧道直達口岸",
        dest: "港珠澳大橋香港口岸的士落客區",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-green",
        badge: "➔"
      }
    ]
  },

  // === 新界西 / 新界東 / 北區 ➔ 香港迪士尼樂園（一程過直達）===
  disney_west: {
    title: "🎢 新界西 ➔ 香港迪士尼樂園",
    alert: "✅ 全程 $0 免費隧道！已鎖定望后石屯門至赤鱲角連接路一程過直達迪士尼樂園的士站。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 香港迪士尼樂園的士站",
        sub: "鎖望后石屯門至赤鱲角連接路經北大嶼山公路直達幻想道交匯處",
        dest: "香港迪士尼樂園的士站",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  disney_east: {
    title: "🎢 新界東 ➔ 香港迪士尼樂園",
    alert: "⚠️ 嚴禁行尖山隧道、獅子山隧道或落火炭路！已鎖定馬場掉頭＋城門隧道一程過直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 香港迪士尼樂園的士站",
        sub: "鎖馬場掉頭＋城門隧道＋汀九橋＋青馬大橋直達幻想道交匯處",
        dest: "香港迪士尼樂園的士站",
        waypoints: ["沙田新界環迴公路_馬場掉頭", "城門隧道_新界東去"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  disney_north: {
    title: "🎢 北區（上水 / 粉嶺） ➔ 香港迪士尼樂園",
    alert: "✅ 全程 $0 免費隧道！經「粉嶺公路 ➔ 新田公路 ➔ 元朗公路 ➔ 屯門公路」並鎖定望后石屯門至赤鱲角連接路直達。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一程過直達 ➔ 香港迪士尼樂園的士站",
        sub: "鎖望后石屯門至赤鱲角連接路走免費屯赤隧道直達幻想道交匯處",
        dest: "香港迪士尼樂園的士站",
        waypoints: ["望后石屯門至赤鱲角連接路_南行入口"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },

  // === 去威爾斯親王醫院（沙田）（一程過直達）===
  wales_west: {
    title: "🏥 新界西 ➔ 威爾斯親王醫院（沙田）",
    alert: "⚠️ 嚴禁行尖山隧道！已鎖定「城門隧道 ➔ 沙田新界環迴公路馬場掉頭」一程過直達威爾斯。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 威爾斯親王醫院的士站",
        sub: "鎖城門隧道＋馬場掉頭直達威爾斯（避開尖山隧道及山路）",
        dest: "威爾斯醫院_的士站",
        waypoints: ["城門隧道_新界東去", "沙田新界環迴公路_馬場掉頭"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  wales_east: {
    title: "🏥 新界東 ➔ 威爾斯親王醫院（沙田）",
    alert: "✅ 新界東許可區內合法直達！切勿誤入大老山或獅子山隧道往九龍方向。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一撳直達 ➔ 威爾斯親王醫院的士站",
        sub: "直達住院主樓暨創傷中心（新大樓）的士站",
        dest: "威爾斯醫院_的士站",
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  wales_north: {
    title: "🏥 北區（上水 / 粉嶺） ➔ 威爾斯親王醫院（沙田）",
    alert: "✅ 沿粉嶺公路 ➔ 吐露港公路合法直達！切勿誤入大老山或獅子山隧道。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "一撳直達 ➔ 威爾斯親王醫院的士站",
        sub: "沿吐露港公路直達住院主樓暨創傷中心（新大樓）的士站",
        dest: "威爾斯醫院_的士站",
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },

  // === 去將軍澳醫院 & 坑口站（分新界西 / 新界東 / 北區，一程過直達）===
  tko_west: {
    title: "🏥 新界西 ➔ 將軍澳醫院 / 坑口站（名成街）",
    alert: "🚨 嚴禁行尖山隧道、獅子山隧道或將軍澳隧道！已鎖定「城門隧道 ➔ 西貢市中心 ➔ 影業路」。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 將軍澳醫院的士站",
        sub: "鎖城門隧道＋西貢市中心＋影業路轉入寶寧里直達醫院",
        dest: "將軍澳醫院的士站",
        waypoints: ["城門隧道_新界東去", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      },
      {
        label: "一程過直達 ➔ 坑口站名成街的士站",
        sub: "鎖城門隧道＋西貢市中心＋影業路前往名成街指定站",
        dest: "坑口站名成街的士站",
        waypoints: ["城門隧道_新界東去", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tko_east: {
    title: "🏥 新界東 ➔ 將軍澳醫院 / 坑口站（名成街）",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！已鎖定「馬鞍山西沙路 ➔ 西貢市中心 ➔ 影業路」。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 將軍澳醫院的士站",
        sub: "鎖馬鞍山西沙路＋西貢市中心＋影業路轉入寶寧里直達醫院",
        dest: "將軍澳醫院的士站",
        waypoints: ["馬鞍山西沙路", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      },
      {
        label: "一程過直達 ➔ 坑口站名成街的士站",
        sub: "鎖馬鞍山西沙路＋西貢市中心＋影業路前往名成街指定站",
        dest: "坑口站名成街的士站",
        waypoints: ["馬鞍山西沙路", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tko_north: {
    title: "🏥 北區（上水 / 粉嶺） ➔ 將軍澳醫院 / 坑口站（名成街）",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！沿吐露港公路並鎖定「馬鞍山西沙路 ➔ 西貢市中心 ➔ 影業路」。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 將軍澳醫院的士站",
        sub: "經吐露港入馬鞍山西沙路＋西貢市中心＋影業路直達醫院",
        dest: "將軍澳醫院的士站",
        waypoints: ["馬鞍山西沙路", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      },
      {
        label: "一程過直達 ➔ 坑口站名成街的士站",
        sub: "經吐露港入馬鞍山西沙路＋西貢市中心＋影業路前往名成街指定站",
        dest: "坑口站名成街的士站",
        waypoints: ["馬鞍山西沙路", "西貢市中心", "影業路"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },

  // === 去青衣機鐵站（分新界西 / 新界東 / 北區，一程過直達）===
  tsingyi_west: {
    title: "🚇 新界西 ➔ 青衣機鐵站",
    alert: "⚠️ 嚴禁行青衣南面長青公路或荃錦山路！已鎖定「青衣北岸公路」直達。⚠️ 塞車時切勿跟地圖轉入荃錦山路或葵涌道，請沿屯門公路直行；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 青衣站青敬路的士站",
        sub: "鎖青衣北岸公路直入青敬路（避開大欖及青衣南面長青公路）",
        dest: "青衣站青敬路的士站",
        waypoints: ["青衣北岸公路"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tsingyi_east: {
    title: "🚇 新界東 ➔ 青衣機鐵站",
    alert: "⚠️ 嚴禁行尖山隧道及青衣南面長青公路！已鎖定「城門隧道 ➔ 青荃橋」直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 青衣站青敬路的士站",
        sub: "鎖城門隧道＋青荃橋直入青敬路（避開長青公路）",
        dest: "青衣站青敬路的士站",
        waypoints: ["城門隧道_新界東去", "青荃橋"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tsingyi_north: {
    title: "🚇 北區（上水 / 粉嶺） ➔ 青衣機鐵站",
    alert: "⚠️ 嚴禁行尖山隧道及青衣南面長青公路！已鎖定「城門隧道 ➔ 青荃橋」直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 青衣站青敬路的士站",
        sub: "經吐露港入城門隧道＋青荃橋直入青敬路（避開長青公路）",
        dest: "青衣站青敬路的士站",
        waypoints: ["城門隧道_新界東去", "青荃橋"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },

  // === 去荃灣站（西樓角路）（分新界西 / 新界東 / 北區，一程過直達）===
  tsuenwan_west: {
    title: "🚇 新界西 ➔ 荃灣站（西樓角路）",
    alert: "⚠️ 切勿誤入荃錦山路或葵涌道！已鎖定新界環迴公路一程過直達。⚠️ 塞車時切勿跟地圖轉入荃錦山路或葵涌道，請沿屯門公路直行；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 荃灣站西樓角路的士站",
        sub: "鎖新界環迴公路直達西樓角路指定綠的站（只限西樓角路落客）",
        dest: "荃灣站西樓角路的士站",
        waypoints: ["新界環迴公路_去荃灣"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tsuenwan_east: {
    title: "🚇 新界東 ➔ 荃灣站（西樓角路）",
    alert: "⚠️ 嚴禁行尖山隧道及切勿誤入葵涌道！已鎖定城門隧道直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 荃灣站西樓角路的士站",
        sub: "鎖城門隧道直達西樓角路指定綠的站（只限西樓角路落客）",
        dest: "荃灣站西樓角路的士站",
        waypoints: ["城門隧道_新界東去"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },
  tsuenwan_north: {
    title: "🚇 北區（上水 / 粉嶺） ➔ 荃灣站（西樓角路）",
    alert: "⚠️ 嚴禁行尖山隧道及切勿誤入葵涌道！已鎖定城門隧道直達。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "一程過直達 ➔ 荃灣站西樓角路的士站",
        sub: "經吐露港入城門隧道直達西樓角路指定綠的站（只限西樓角路落客）",
        dest: "荃灣站西樓角路的士站",
        waypoints: ["城門隧道_新界東去"],
        color: "btn-purple",
        badge: "➔"
      }
    ]
  },

  // === 起點：威爾斯親王醫院 ➔ 去新界西 / 新界東 / 北區 ===
  from_wales_west: {
    title: "🏥 起點：威爾斯親王醫院 ➔ 去新界西",
    alert: "⚠️ 嚴禁行尖山隧道！先按【第 1 步】經馬場段上城門隧道。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 經馬場段上城門隧道",
        sub: "經馬場段入城門隧道（到達城門隧道後提醒第 2 步）",
        dest: "城門隧道_新界東去",
        waypoints: ["威爾斯_馬場段中途站"],
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】過城門後 ➔ 開地圖搜乘客新界西地址",
        sub: "過隧道後唔行大欖請順行「屯門公路 ➔ 元朗公路」返屯門／元朗／天水圍",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_wales_east: {
    title: "🏥 起點：威爾斯親王醫院 ➔ 去新界東",
    alert: "✅ 新界東許可區內合法出發！直接打開地圖輸入沙田／馬鞍山／大埔地址即可（切勿入九龍方向隧道）。",
    safe: true,
    buttons: [
      {
        label: "一撳打開地圖 ➔ 輸入乘客新界東目的地",
        sub: "直接輸入沙田／馬鞍山／大埔目的地即可",
        dest: "",
        color: "btn-green",
        badge: "➔"
      }
    ]
  },
  from_wales_north: {
    title: "🏥 起點：威爾斯親王醫院 ➔ 去北區（上水 / 粉嶺）",
    alert: "✅ 合法出發！直接打開地圖沿「吐露港公路 ➔ 粉嶺公路」輸入上水／粉嶺地址即可（切勿入九龍方向隧道）。",
    safe: true,
    buttons: [
      {
        label: "一撳打開地圖 ➔ 輸入乘客北區目的地",
        sub: "沿吐露港公路 ➔ 粉嶺公路北上，直接輸入上水／粉嶺地址即可",
        dest: "",
        color: "btn-green",
        badge: "➔"
      }
    ]
  },

  // === 起點喺樞紐 ➔ 出發去新界西 / 新界東 / 北區（回程分兩步）===
  from_airport_west: {
    title: "✈️ 起點：機場 / 大橋 / 迪士尼 ➔ 去新界西",
    alert: "✅ 全程 $0 免費隧道！先按【第 1 步】直出屯赤隧道（望后石屯門至赤鱲角連接路）。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 望后石屯門至赤鱲角連接路",
        sub: "鎖死行免費屯赤隧道（到達望后石連接路後自動提醒第 2 步）",
        dest: "望后石屯門至赤鱲角連接路",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】出隧道後 ➔ 開地圖搜乘客新界西地址",
        sub: "已安全出到屯門！直接輸入屯門／元朗／天水圍目的地即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_airport_east: {
    title: "✈️ 起點：機場 / 大橋 / 迪士尼 ➔ 去新界東",
    alert: "⚠️ 嚴禁行尖山隧道或獅子山隧道！先按【第 1 步】經「城門隧道 ➔ 火炭新界環迴公路」。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 經城門隧道去火炭環迴公路",
        sub: "鎖死經城門隧道去火炭新界環迴公路（到達後自動提醒第 2 步）",
        dest: "火炭新界環迴公路",
        waypoints: ["城門隧道"],
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】到達後 ➔ 開地圖搜乘客新界東地址",
        sub: "已安全北上吐露港！直接輸入沙田／馬鞍山／大埔地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_airport_north: {
    title: "✈️ 起點：機場 / 大橋 / 迪士尼 ➔ 去北區（上水 / 粉嶺）",
    alert: "✅ 全程 $0 免費隧道！先按【第 1 步】出免費屯赤隧道。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: true,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 望后石屯門至赤鱲角連接路",
        sub: "鎖死行免費屯赤隧道（到達望后石連接路後自動提醒第 2 步）",
        dest: "望后石屯門至赤鱲角連接路",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】出隧道後 ➔ 開地圖搜乘客北區地址",
        sub: "順行屯門／元朗／新田／粉嶺公路北上，直接輸入上水／粉嶺地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_tsingyi_west: {
    title: "🚇 起點：青衣機鐵站 ➔ 去新界西",
    alert: "⚠️ 嚴禁落青衣南面長青公路！先按【第 1 步】經「青衣北岸公路」。⚠️ 塞車時切勿跟地圖轉入荃錦山路或葵涌道，請沿屯門公路直行；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 青衣北岸公路",
        sub: "鎖死由北面出青衣（到達青衣北岸公路後自動提醒第 2 步）",
        dest: "青衣北岸公路",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】到達後 ➔ 開地圖搜乘客新界西地址",
        sub: "順行往新界西方向，直接輸入屯門／元朗／天水圍地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_tsuenwan_west: {
    title: "🚇 起點：荃灣站（西樓角路） ➔ 去新界西",
    alert: "⚠️ 切勿誤入葵涌道或荃錦山路！先按【第 1 步】沿「新界環迴公路」出荃灣。⚠️ 塞車時切勿跟地圖轉入荃錦山路或葵涌道，請沿屯門公路直行；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 新界環迴公路",
        sub: "鎖死出荃灣上屯門公路（到達新界環迴公路後提醒第 2 步）",
        dest: "新界環迴公路",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】到達後 ➔ 開地圖搜乘客新界西地址",
        sub: "順行「屯門公路 ➔ 元朗公路」直入屯門／元朗／天水圍地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_tw_ty_east: {
    title: "🚇 起點：青衣站 / 荃灣站 ➔ 去新界東",
    alert: "⚠️ 切勿誤入葵涌道或青衣南面長青公路！先按【第 1 步】上城門隧道。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 城門隧道",
        sub: "到達城門隧道後自動提醒搜乘客地址",
        dest: "城門隧道",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】過隧道後 ➔ 開地圖搜乘客新界東地址",
        sub: "已過禁區風險位，直接輸入沙田／馬鞍山／大埔地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_tw_ty_north: {
    title: "🚇 起點：青衣站 / 荃灣站 ➔ 去北區（上水 / 粉嶺）",
    alert: "⚠️ 切勿誤入葵涌道或青衣南面長青公路！先按【第 1 步】上城門隧道。⚠️ 塞車時切勿跟地圖落火炭路，見到轉左提醒請直行跟主幹線；如彈出更快路線請按「取消」。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 城門隧道",
        sub: "到達城門隧道後自動提醒搜乘客地址",
        dest: "城門隧道",
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】過隧道後 ➔ 開地圖搜乘客北區地址",
        sub: "沿吐露港公路 ➔ 粉嶺公路北上，直接輸入上水／粉嶺地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },
  from_tko: {
    title: "🏥 起點：將軍澳醫院 / 坑口 ➔ 去新界各區",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！先按【第 1 步】經「馬鞍山西沙路」去「橋下路」。⚠️ 塞車提示：Google Maps 可能因塞車自動改行錯路或彈出更快路線，請按「取消」並留意路面禁區牌。",
    safe: false,
    buttons: [
      {
        label: "【第 1 步】先撳呢度 ➔ 經馬鞍山西沙路去橋下路",
        sub: "鎖死經馬鞍山西沙路去橋下路（到達橋下路後提醒第 2 步）",
        dest: "橋下路",
        waypoints: ["馬鞍山西沙路"],
        color: "btn-orange",
        badge: "①",
        watchNextIndex: 1
      },
      {
        label: "【第 2 步】到達後 ➔ 開地圖搜乘客目的地",
        sub: "已出禁區！此時喺 Google Maps 直接輸入乘客新界地址即可",
        dest: "",
        color: "btn-green",
        badge: "②"
      }
    ]
  },

  // === 陸路口岸（分新界西 / 新界東 / 北區）===
  borders_west: {
    title: "🛂 新界西出發 ➔ 陸路口岸（去羅湖請喺上水站的士站落客）",
    alert: "⚠️ 去羅湖必須喺「上水站的士站」落客轉乘東鐵，無禁區紙嚴禁駛入羅湖邊境禁區；其餘口岸均屬新界許可區，可直接前往。",
    safe: false,
    buttons: [
      { label: "🌉 深圳灣口岸", sub: "新界西直接順行前往深圳灣口岸", dest: "深圳灣公路大橋", color: "btn-blue", badge: "➔" },
      { label: "🚇 福田口岸（落馬洲支線）", sub: "經新田公路直達落馬洲支線管制站", dest: "落馬洲支線管制站公共運輸交匯處", color: "btn-blue", badge: "➔" },
      { label: "🛂 落馬洲管制站（新皇崗）", sub: "經新田公路按指定路線前往落馬洲管制站", dest: "落馬洲管制站", waypoints: ["落馬洲管制站_中途點"], color: "btn-blue", badge: "➔" },
      { label: "🚆 羅湖 ➔ 上水站的士站落客（禁入羅湖）", sub: "喺上水站的士站落客，乘客自行轉乘東鐵", dest: "上水站C出口", color: "btn-orange", badge: "➔" },
      { label: "🛂 香園圍管制站（蓮塘）", sub: "經粉嶺公路直達香園圍管制站", dest: "香園圍管制站", color: "btn-blue", badge: "➔" }
    ]
  },
  borders_east: {
    title: "🛂 新界東出發 ➔ 陸路口岸（去羅湖請喺上水站的士站落客）",
    alert: "⚠️ 去羅湖必須喺「上水站的士站」落客轉乘東鐵，無禁區紙嚴禁駛入羅湖邊境禁區；其餘口岸均屬新界許可區，可直接前往。",
    safe: false,
    buttons: [
      { label: "🚆 羅湖 ➔ 上水站的士站落客（禁入羅湖）", sub: "經吐露港／粉嶺公路到上水站的士站落客，轉乘東鐵", dest: "上水站C出口", color: "btn-orange", badge: "➔" },
      { label: "🛂 香園圍管制站（蓮塘）", sub: "經吐露港／粉嶺公路直達香園圍管制站", dest: "香園圍管制站", color: "btn-blue", badge: "➔" },
      { label: "🚇 福田口岸（落馬洲支線）", sub: "經粉嶺公路／新田公路直達落馬洲支線管制站", dest: "落馬洲支線管制站公共運輸交匯處", color: "btn-blue", badge: "➔" },
      { label: "🛂 落馬洲管制站（新皇崗）", sub: "經粉嶺公路／新田公路前往落馬洲管制站", dest: "落馬洲管制站", waypoints: ["落馬洲管制站_中途點"], color: "btn-blue", badge: "➔" },
      { label: "🌉 深圳灣口岸", sub: "鎖城門隧道經新界西前往深圳灣口岸", dest: "深圳灣公路大橋", waypoints: ["城門隧道_新界東去"], color: "btn-blue", badge: "➔" }
    ]
  },
  borders_north: {
    title: "🛂 北區（上水 / 粉嶺）出發 ➔ 陸路口岸",
    alert: "⚠️ 去羅湖必須喺「上水站的士站」落客轉乘東鐵，無禁區紙嚴禁駛入羅湖邊境禁區；其餘口岸均屬新界許可區，可直接前往。",
    safe: false,
    buttons: [
      { label: "🚆 羅湖 ➔ 上水站的士站落客（禁入羅湖）", sub: "喺上水站的士站落客，乘客自行轉乘東鐵", dest: "上水站C出口", color: "btn-orange", badge: "➔" },
      { label: "🛂 香園圍管制站（蓮塘）", sub: "沿香園圍公路直達管制站", dest: "香園圍管制站", color: "btn-blue", badge: "➔" },
      { label: "🚇 福田口岸（落馬洲支線）", sub: "沿粉嶺／新田公路直達落馬洲支線管制站", dest: "落馬洲支線管制站公共運輸交匯處", color: "btn-blue", badge: "➔" },
      { label: "🛂 落馬洲管制站（新皇崗）", sub: "沿粉嶺／新田公路按指定路線前往落馬洲管制站", dest: "落馬洲管制站", waypoints: ["落馬洲管制站_中途點"], color: "btn-blue", badge: "➔" },
      { label: "🌉 深圳灣口岸", sub: "沿粉嶺／新田／元朗公路前往深圳灣口岸", dest: "深圳灣公路大橋", color: "btn-blue", badge: "➔" }
    ]
  },

  // === 新界區內三大醫院（分新界西 / 新界東 / 北區）===
  hospitals_west: {
    title: "🏥 新界西出發 ➔ 新界三大醫院",
    alert: "✅ 屯門醫院、博愛醫院及北區醫院均在合法營運範圍內，直接撳制前往（去沙田威爾斯請用專屬分區路線）。",
    safe: true,
    buttons: [
      { label: "🏥 屯門醫院（屯門青松觀路）", sub: "直達屯門醫院主座的士站", dest: "屯門醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 博愛醫院（元朗坳頭）", sub: "直達博愛醫院的士站", dest: "博愛醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 北區醫院（上水保健路）", sub: "順行新田公路／粉嶺公路直達北區醫院正門", dest: "北區醫院的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  hospitals_east: {
    title: "🏥 新界東出發 ➔ 新界三大醫院",
    alert: "✅ 北區醫院、屯門醫院及博愛醫院均在合法營運範圍內，直接撳制前往（去沙田威爾斯請用專屬分區路線）。",
    safe: true,
    buttons: [
      { label: "🏥 北區醫院（上水保健路）", sub: "沿吐露港／粉嶺公路直達北區醫院正門的士站", dest: "北區醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 博愛醫院（元朗坳頭）", sub: "經粉嶺公路／新田公路前往博愛醫院", dest: "博愛醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 屯門醫院（屯門青松觀路）", sub: "經粉嶺公路／新田公路前往屯門醫院主座", dest: "屯門醫院的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  hospitals_north: {
    title: "🏥 北區（上水 / 粉嶺）出發 ➔ 新界三大醫院",
    alert: "✅ 北區醫院（區內）、博愛醫院及屯門醫院均在合法營運範圍內，直接撳制前往（去沙田威爾斯請用專屬分區路線）。",
    safe: true,
    buttons: [
      { label: "🏥 北區醫院（上水保健路）", sub: "北區區內直達北區醫院正門的士站", dest: "北區醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 博愛醫院（元朗坳頭）", sub: "沿粉嶺公路／新田公路直達博愛醫院的士站", dest: "博愛醫院的士站", color: "btn-purple", badge: "➔" },
      { label: "🏥 屯門醫院（屯門青松觀路）", sub: "沿粉嶺／新田／元朗公路直達屯門醫院主座", dest: "屯門醫院的士站", color: "btn-purple", badge: "➔" }
    ]
  }
};

function renderMenu(menuKey, pushStack) {
  stopWaypointTracker();
  const menu = MODE_MENUS[menuKey];
  if (!menu) return;

  if (pushStack) {
    navHistoryStack.push({ type: "menu", key: menuKey });
    saveNavState();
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
    btn.className = `choice-btn ${opt.colorClass || ""}`.trim();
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
  saveNavState();
  renderMenu(modeKey, true);
}

function renderResult(resultKey, pushStack) {
  stopWaypointTracker();
  const res = ROUTE_RESULTS[resultKey];
  if (!res) return;

  if (pushStack) {
    navHistoryStack.push({ type: "result", key: resultKey });
    saveNavState();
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
  alertBox.innerHTML = formatAlertHtml(res.alert);
  alertBox.className = res.safe ? "route-alert-box safe-alert" : "route-alert-box";

  const btnContainer = document.getElementById("step3-buttons");
  btnContainer.innerHTML = "";
  res.buttons.forEach((b, idx) => {
    const a = document.createElement("a");
    const domId = `route-step-btn-${idx}`;
    a.id = domId;
    a.className = `nav-btn ${b.color}`;
    a.href = buildMapsUrl(b.dest, b.waypoints);
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `
      <div class="btn-top"><span>${b.label}</span><span class="arrow">${b.badge}</span></div>
      <div class="btn-sub">${b.sub}</div>
    `;

    if (typeof b.watchNextIndex === "number" && res.buttons[b.watchNextIndex]) {
      const nextDomId = `route-step-btn-${b.watchNextIndex}`;
      a.addEventListener("click", () => {
        startWaypointTrackerNonBlocking(b.dest, res.buttons[b.watchNextIndex], nextDomId);
      });
    }

    btnContainer.appendChild(a);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackStep() {
  stopWaypointTracker();
  navHistoryStack.pop();
  saveNavState();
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
  saveNavState();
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
    saveNavState();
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

(function restoreNavStateOnLoad() {
  try {
    const raw = sessionStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved) && saved.length > 0) {
      navHistoryStack = saved;
      const last = navHistoryStack[navHistoryStack.length - 1];
      if (last.type === "menu") {
        renderMenu(last.key, false);
      } else if (last.type === "result") {
        renderResult(last.key, false);
      }
    }
  } catch (err) {}
})();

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

// =========================================================
// 全港 12 個專用石油氣站座標 + 預設由近到遠排序
// =========================================================
const DEDICATED_STATION_COORDS = {
  kwai_chung:   { lat: 22.3536, lng: 114.1328 }, // 葵涌葵安道
  mei_foo:      { lat: 22.3372, lng: 114.1426 }, // 美孚深旺道
  kwun_tong:    { lat: 22.3075, lng: 114.2286 }, // 觀塘偉樂街
  kowloon_bay:  { lat: 22.3204, lng: 114.2098 }, // 九龍灣祥業街
  west_kowloon: { lat: 22.3176, lng: 114.1566 }, // 西九龍翱翔道
  tai_po:       { lat: 22.4569, lng: 114.1733 }, // 大埔元洲仔
  yuen_long:    { lat: 22.4514, lng: 114.0112 }, // 元朗德業街
  ma_on_shan:   { lat: 22.4235, lng: 114.2315 }, // 馬鞍山恆耀街
  wan_chai:     { lat: 22.2798, lng: 114.1818 }, // 灣仔馬師道
  sheung_wan:   { lat: 22.2886, lng: 114.1476 }, // 上環豐物道
  tuen_mun:     { lat: 22.3886, lng: 113.9756 }, // 屯門業旺路
  chai_wan:     { lat: 22.2647, lng: 114.2414 }, // 柴灣豐業街
};

function calcDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function ensureStationGridAndDistEl(key) {
  let priceEl = document.getElementById(`price-${key}`);
  let card = priceEl ? priceEl.closest("a, button, div.nav-btn") : null;
  let grid = card ? card.parentElement : document.getElementById("dedicated-stations-grid");

  if (grid && !grid.id) {
    grid.id = "dedicated-stations-grid";
  }

  if (card && !card.getAttribute("data-station-key")) {
    card.setAttribute("data-station-key", key);
  }

  let distEl = document.getElementById(`dist-${key}`);
  if (!distEl && card) {
    distEl = document.createElement("div");
    distEl.id = `dist-${key}`;
    distEl.className = "btn-sub";
    card.appendChild(distEl);
  }

  return { grid, card, distEl };
}

function sortDedicatedStationsByLocation(userLat, userLng) {
  const dedicatedKeys = Object.keys(DEDICATED_STATION_COORDS);
  let grid = document.getElementById("dedicated-stations-grid");
  const locStatusEl = document.getElementById("lpg-location-status");

  dedicatedKeys.forEach((key) => {
    const info = ensureStationGridAndDistEl(key);
    if (!grid && info.grid) grid = info.grid;
  });

  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll("[data-station-key]"));
  const ranked = cards.map((card) => {
    const key = card.getAttribute("data-station-key");
    const coords = DEDICATED_STATION_COORDS[key];
    const dist = coords
      ? calcDistanceKm(userLat, userLng, coords.lat, coords.lng)
      : Number.POSITIVE_INFINITY;
    return { card, key, dist };
  });

  ranked.sort((a, b) => a.dist - b.dist);

  ranked.forEach(({ card, key, dist }, index) => {
    grid.appendChild(card);
    const { distEl } = ensureStationGridAndDistEl(key);
    if (distEl && Number.isFinite(dist)) {
      const label = dist < 1 ? `${Math.round(dist * 1000)} 米` : `${dist.toFixed(1)} 公里`;
      const nearestTag = index === 0 ? "（最近）" : "";
      distEl.textContent = `📏 距離約 ${label}${nearestTag}`;
    }
  });

  if (locStatusEl) {
    locStatusEl.textContent = "📍 已按目前位置由近到遠排列（直線距離供參考）";
  }
}

function requestAndSortNearestStations() {
  const locStatusEl = document.getElementById("lpg-location-status");
  if (!navigator.geolocation) {
    if (locStatusEl) {
      locStatusEl.textContent = "📍 瀏覽器不支援定位，維持預設次序";
    }
    return;
  }

  if (locStatusEl) {
    locStatusEl.textContent = "📍 正在定位中，按距離由近到遠排列...";
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      sortDedicatedStationsByLocation(pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      if (locStatusEl) {
        locStatusEl.textContent = "📍 未取得定位權限，維持預設次序（可開定位後按「重新定位排序」）";
      }
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
  );
}

// =========================================================
// 讀取自動更新之石油氣價（lpg-prices.json）
// =========================================================
async function loadLpgPrices() {
  const statusEl = document.getElementById("lpg-sync-status");

  const dedicatedKeys = [
    "kwai_chung", "mei_foo", "kwun_tong", "kowloon_bay",
    "west_kowloon", "tai_po", "yuen_long", "ma_on_shan",
    "wan_chai", "sheung_wan", "tuen_mun", "chai_wan"
  ];

  const nonDedicatedKeys = [
    "sha_tin", "tai_po_industrial", "airport"
  ];

  try {
    const res = await fetch(`./lpg-prices.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (statusEl) {
      statusEl.textContent = `🗓️ 氣價資料檢查時間：${data.updated_at || "未知"}（來源：機電工程署）`;
    }

    const stations = data.stations || {};

    dedicatedKeys.forEach((key) => {
      ensureStationGridAndDistEl(key);
      const el = document.getElementById(`price-${key}`);
      if (!el) return;
      const info = stations[key] || {};
      if (typeof info.price === "number") {
        el.textContent = `💰 官方上限價：HK$ ${info.price.toFixed(2)} / 升`;
      } else {
        el.textContent = `ℹ️ ${info.note || "專用氣站（以油站現場牌價為準）"}`;
      }
    });

    nonDedicatedKeys.forEach((key) => {
      const el = document.getElementById(`price-${key}`);
      if (!el) return;
      const info = stations[key] || {};
      el.textContent = `ℹ️ ${info.note || "非專用氣站（不設政府上限價・以現場牌價為準）"}`;
    });
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = "🗓️ 氣價資料暫未能自動更新（以現場牌價為準）";
    }
    dedicatedKeys.forEach((key) => {
      ensureStationGridAndDistEl(key);
      const el = document.getElementById(`price-${key}`);
      if (el) el.textContent = "ℹ️ 專用氣站（以油站現場牌價為準）";
    });
    nonDedicatedKeys.forEach((key) => {
      const el = document.getElementById(`price-${key}`);
      if (el) el.textContent = "ℹ️ 非專用氣站（不設政府上限價・以現場牌價為準）";
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadLpgPrices();
  requestAndSortNearestStations();

  const sortBtn = document.getElementById("btn-sort-nearest");
  if (sortBtn) {
    sortBtn.addEventListener("click", () => {
      requestAndSortNearestStations();
    });
  }
});
