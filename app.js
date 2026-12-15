// =========================================================
// 1. PWA Manifest 動態注入
// =========================================================
(function initManifest() {
  const manifestData = {
    name: "新界的士（綠的）專屬防禁區導航",
    short_name: "綠的導航",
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
// 2. 顯示與語音設定
// =========================================================
let voiceEnabled = true;
let selectedRegion = "auto";

function toggleVoice() {
  voiceEnabled = !voiceEnabled;
  const btn = document.getElementById("voice-toggle-btn");
  if (btn) {
    btn.classList.toggle("active", voiceEnabled);
    btn.textContent = voiceEnabled ? "🔊 語音開" : "🔇 靜音";
  }
  if (voiceEnabled) speakCantonese("語音導航已開啟");
}

function speakCantonese(text) {
  if (!voiceEnabled || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "zh-HK";
  utter.rate = 1.05;
  window.speechSynthesis.speak(utter);
}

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
  document.getElementById("tab-" + tabName).classList.add("active");
  btnEl.classList.add("active");
  if (tabName === "nav" && map) {
    setTimeout(() => map.invalidateSize(), 120);
  }
}

// =========================================================
// 3. 網頁內建「綠的專屬導航地圖引擎」（Leaflet + OSRM 合法走廊）
// =========================================================
let map;
let userMarker;
let routePolyline;
let destMarker;
let watchId = null;
let currentPos = [22.3918, 113.9725]; // 預設屯門市中心座標（待 GPS 覆蓋）
let activeRouteSteps = [];
let currentStepIdx = 0;

// 預設合法目的地與強制合法走廊途經點（完全鎖死不入九龍禁區）
const GREEN_TAXI_DESTINATIONS = {
  shenzhen_bay: {
    name: "深圳灣口岸的士落客區",
    coords: [22.5039, 113.9447],
    getWaypoints: () => []
  },
  futian: {
    name: "福田口岸（落馬洲支線）",
    coords: [22.5146, 114.0658],
    getWaypoints: () => []
  },
  huanggang: {
    name: "新皇崗口岸（落馬洲管制站）",
    coords: [22.5165, 114.0751],
    getWaypoints: () => []
  },
  airport: {
    name: "香港國際機場一號客運大樓",
    coords: [22.3135, 113.9365],
    getWaypoints: (region) =>
      region === "nt_east"
        ? [[22.3822, 114.1485], [22.3638, 114.0792]] // 鎖城門隧道 + 汀九橋（嚴禁尖山）
        : [[22.3452, 113.9412]] // 鎖屯赤隧道（免費）
  },
  hzmb: {
    name: "港珠澳大橋香港口岸",
    coords: [22.3168, 113.9506],
    getWaypoints: (region) =>
      region === "nt_east"
        ? [[22.3822, 114.1485], [22.3621, 114.1045]] // 鎖城門 + 青荃橋 + 青衣北岸
        : [[22.3452, 113.9412]] // 鎖屯赤隧道
  },
  disney: {
    name: "香港迪士尼樂園的士站",
    coords: [22.3156, 114.0448],
    getWaypoints: (region) =>
      region === "nt_east"
        ? [[22.3822, 114.1485], [22.3638, 114.0792]] // 鎖城門 + 汀九橋
        : [[22.3452, 113.9412]] // 鎖屯赤隧道
  },
  tsing_yi: {
    name: "青衣機鐵站（青敬路指定站）",
    coords: [22.3586, 114.1072],
    getWaypoints: (region) =>
      region === "nt_east"
        ? [[22.3822, 114.1485], [22.3635, 114.1098]] // 鎖城門 + 青荃橋
        : [[22.3638, 114.0792], [22.3621, 114.1045]] // 鎖汀九橋 + 青衣北岸
  },
  tsuen_wan: {
    name: "荃灣站（西樓角路指定站）",
    coords: [22.3736, 114.1182],
    getWaypoints: (region) =>
      region === "nt_east"
        ? [[22.3822, 114.1485]] // 鎖城門隧道（防尖山/葵涌道）
        : []
  },
  hang_hau: {
    name: "坑口站（名成街指定落客區）",
    coords: [22.3161, 114.2644],
    getWaypoints: (region) =>
      region === "nt_west"
        ? [[22.3822, 114.1485], [22.4265, 114.2682], [22.3365, 114.2635], [22.3185, 114.2645]] // 城門 + 西沙路 + 清水灣道 + 影業路
        : [[22.4265, 114.2682], [22.3365, 114.2635], [22.3185, 114.2645]] // 西沙路/西貢 + 清水灣道 + 影業路
  },
  tko_hospital: {
    name: "將軍澳醫院的士站（寶寧里）",
    coords: [22.3181, 114.2698],
    getWaypoints: (region) =>
      region === "nt_west"
        ? [[22.3822, 114.1485], [22.4265, 114.2682], [22.3365, 114.2635], [22.3185, 114.2645]]
        : [[22.4265, 114.2682], [22.3365, 114.2635], [22.3185, 114.2645]]
  },
  pwh: {
    name: "威爾斯親王醫院的士站",
    coords: [22.3797, 114.2016],
    getWaypoints: () => []
  },
  ndh: {
    name: "北區醫院的士站",
    coords: [22.4968, 114.1246],
    getWaypoints: () => []
  },
  tmh: {
    name: "屯門醫院的士站",
    coords: [22.4071, 113.9762],
    getWaypoints: () => []
  },
  poh: {
    name: "博愛醫院的士站",
    coords: [22.4452, 114.0415],
    getWaypoints: () => []
  }
};

// 市區禁區黑名單警戒點（當實時 GPS 接近 600 米內發出語音及畫面紅燈警告）
const RESTRICTED_ZONES = [
  { name: "尖山隧道 / 青沙公路（九龍禁區方向）", coords: [22.3578, 114.1615], radius: 650 },
  { name: "獅子山隧道（九龍禁區方向）", coords: [22.3585, 114.1795], radius: 600 },
  { name: "大老山隧道（九龍禁區方向）", coords: [22.3752, 114.2125], radius: 600 },
  { name: "葵涌道 / 呈祥道市區禁區", coords: [22.3515, 114.1295], radius: 650 },
  { name: "將軍澳隧道（市區禁區方向）", coords: [22.3168, 114.2485], radius: 650 }
];

// 初始化網頁內建地圖
(function initMap() {
  if (typeof L === "undefined") return;
  map = L.map("green-taxi-map", { zoomControl: false }).setView(currentPos, 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: "© OpenStreetMap"
  }).addTo(map);

  // 在地圖上畫出市區禁區警戒紅圈
  RESTRICTED_ZONES.forEach((zone) => {
    L.circle(zone.coords, {
      color: "#ef4444",
      fillColor: "#dc2626",
      fillOpacity: 0.25,
      radius: zone.radius
    })
      .addTo(map)
      .bindPopup(`🚫 <b>禁區警戒：</b>${zone.name}`);
  });

  locateUser(false);
})();

function selectStartRegion(region, btnEl) {
  selectedRegion = region;
  document.querySelectorAll(".region-btn").forEach((b) => b.classList.remove("active"));
  btnEl.classList.add("active");
}

function detectRegionFromCoords(lat, lng) {
  if (selectedRegion !== "auto") return selectedRegion;
  // 簡單經度分界：114.135 以東（沙田、大埔、北區、馬鞍山、西貢）屬新界東；以西（屯門、元朗、天水圍）屬新界西
  return lng >= 114.135 ? "nt_east" : "nt_west";
}

function locateUser(panToUser) {
  if (!("geolocation" in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      currentPos = [pos.coords.latitude, pos.coords.longitude];
      updateUserMarker(currentPos);
      if (panToUser && map) map.setView(currentPos, 15);
    },
    () => {
      // 若瀏覽器未授權 GPS，保留預設位置並提示
      document.getElementById("hud-status").textContent = "⚠️ 未開 GPS（使用預設起點）";
    },
    { enableHighAccuracy: true, timeout: 6000 }
  );
}

function updateUserMarker(coords) {
  if (!map) return;
  if (!userMarker) {
    userMarker = L.circleMarker(coords, {
      radius: 9,
      fillColor: "#3b82f6",
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1
    }).addTo(map);
  } else {
    userMarker.setLatLng(coords);
  }
}

function onPresetSelectChange() {
  const key = document.getElementById("preset-dest-select").value;
  if (key) {
    document.getElementById("custom-dest-input").value = "";
    quickStart(key);
  }
}

function quickStart(destKey) {
  const destObj = GREEN_TAXI_DESTINATIONS[destKey];
  if (!destObj) return;
  document.getElementById("preset-dest-select").value = destKey;

  const region = detectRegionFromCoords(currentPos[0], currentPos[1]);
  const waypoints = destObj.getWaypoints(region);
  calculateAndStartRoute(currentPos, destObj.coords, waypoints, destObj.name);
}

async function startSmartNavigation() {
  const presetKey = document.getElementById("preset-dest-select").value;
  const customText = document.getElementById("custom-dest-input").value.trim();

  if (customText) {
    document.getElementById("hud-status").textContent = "🔍 搜尋目的地...";
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(customText + " 香港")}&limit=1`;
      const res = await fetch(url);
      const data = await res.json();
      if (!data || data.length === 0) {
        alert("搵唔到呢個地點，請試吓輸入更完整嘅屋苑或地標名稱。");
        return;
      }
      const targetLat = parseFloat(data[0].lat);
      const targetLng = parseFloat(data[0].lon);

      // 檢查係咪純市區禁區（九龍／港島核心範圍）
      if (targetLat < 22.342 && targetLng > 114.125 && targetLng < 114.245) {
        const warnMsg = "⚠️ 警告：該地點位於九龍／港島市區禁區，新界的士不可直達！請改揀「荃灣站、青衣站或坑口站」交界落客。";
        document.getElementById("hud-warning").style.display = "block";
        document.getElementById("hud-warning").textContent = warnMsg;
        speakCantonese(warnMsg);
        return;
      }

      // 若跨東西新界長途，自動加城門隧道作合法分水嶺
      const startRegion = detectRegionFromCoords(currentPos[0], currentPos[1]);
      const destRegion = targetLng >= 114.135 ? "nt_east" : "nt_west";
      const waypoints = startRegion !== destRegion ? [[22.3822, 114.1485]] : [];

      calculateAndStartRoute(currentPos, [targetLat, targetLng], waypoints, customText);
    } catch (e) {
      alert("網絡搜尋失敗，請檢查手機流動數據連線。");
    }
  } else if (presetKey) {
    quickStart(presetKey);
  } else {
    alert("請先揀選目的地，或輸入想去嘅地點。");
  }
}

function navigateToCoords(lat, lng, title) {
  switchTab("nav", document.querySelector(".tab-btn"));
  calculateAndStartRoute(currentPos, [lat, lng], [], title);
}

async function calculateAndStartRoute(startCoords, endCoords, waypoints, destName) {
  document.getElementById("hud-status").textContent = "⏳ 計算合法綠的路綫...";
  document.getElementById("hud-warning").style.display = "none";

  // 組合 OSRM 座標串：lng,lat;lng,lat...
  const allPoints = [startCoords, ...waypoints, endCoords];
  const coordString = allPoints.map((p) => `${p[1]},${p[0]}`).join(";");

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(osrmUrl);
    const data = await res.json();

    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      document.getElementById("hud-status").textContent = "❌ 路綫計算失敗";
      return;
    }

    const route = data.routes[0];
    const distKm = (route.distance / 1000).toFixed(1);
    const durMin = Math.max(1, Math.round(route.duration / 60));

    // 畫出綠色合法導航線
    if (routePolyline) map.removeLayer(routePolyline);
    if (destMarker) map.removeLayer(destMarker);

    const latLngs = route.geometry.coordinates.map((c) => [c[1], c[0]]);
    routePolyline = L.polyline(latLngs, {
      color: "#10b981",
      weight: 7,
      opacity: 0.92
    }).addTo(map);

    destMarker = L.marker(endCoords).addTo(map).bindPopup(`🏁 <b>${destName}</b>`).openPopup();
    map.fitBounds(routePolyline.getBounds(), { padding: [30, 30] });

    // 提取轉彎指令步驟
    activeRouteSteps = [];
    route.legs.forEach((leg) => {
      leg.steps.forEach((step) => {
        activeRouteSteps.push({
          instruction: formatCantoneseStep(step),
          location: [step.maneuver.location[1], step.maneuver.location[0]],
          distance: Math.round(step.distance)
        });
      });
    });
    currentStepIdx = 0;

    // 更新導航 HUD 與語音提示
    document.getElementById("hud-status").textContent = `🟢 合法導航中 ➔ ${destName}`;
    document.getElementById("hud-metrics").textContent = `${distKm} km · 約 ${durMin} 分鐘`;
    const firstInst = activeRouteSteps[0] ? activeRouteSteps[0].instruction : `沿合法路綫前往 ${destName}`;
    document.getElementById("hud-instruction").textContent = firstInst;
    document.getElementById("stop-nav-btn").style.display = "block";

    speakCantonese(`開始導航去${destName}，全程${distKm}公里，約${durMin}分鐘。${firstInst}`);
    startGpsTracking(destName);
  } catch (err) {
    document.getElementById("hud-status").textContent = "❌ 連線異常，請重試";
  }
}

function formatCantoneseStep(step) {
  const road = step.name ? `進入${step.name}` : "";
  const type = step.maneuver.type;
  const mod = step.maneuver.modifier || "";
  const dist = step.distance > 50 ? `前方 ${Math.round(step.distance)} 米` : "隨即";

  if (type === "arrive") return "🏁 已到達目的地指定落客區";
  if (type === "roundabout") return `${dist}進入迴旋處${road}`;
  if (mod.includes("left")) return `${dist}靠左／左轉${road}`;
  if (mod.includes("right")) return `${dist}靠右／右轉${road}`;
  return `${dist}直行${road}`;
}

function startGpsTracking(destName) {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  if (!("geolocation" in navigator)) return;

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      currentPos = [pos.coords.latitude, pos.coords.longitude];
      updateUserMarker(currentPos);
      if (map) map.panTo(currentPos);

      // 1. 檢查是否接近市區禁區警戒線
      let nearDanger = null;
      for (const z of RESTRICTED_ZONES) {
        const d = getDistanceMeters(currentPos[0], currentPos[1], z.coords[0], z.coords[1]);
        if (d <= z.radius) {
          nearDanger = z.name;
          break;
        }
      }
      const warnEl = document.getElementById("hud-warning");
      if (nearDanger) {
        warnEl.style.display = "block";
        warnEl.textContent = `🚨 禁區警報！前方接近「${nearDanger}」，切勿駛入！`;
        speakCantonese(`警告！前方接近${nearDanger}，切勿駛入禁區`);
      } else {
        warnEl.style.display = "none";
      }

      // 2. 更新下一個轉彎路口提示
      if (activeRouteSteps.length > 0 && currentStepIdx < activeRouteSteps.length) {
        const nextStep = activeRouteSteps[currentStepIdx];
        const distToTurn = getDistanceMeters(
          currentPos[0],
          currentPos[1],
          nextStep.location[0],
          nextStep.location[1]
        );
        if (distToTurn < 45 && currentStepIdx < activeRouteSteps.length - 1) {
          currentStepIdx++;
          const upcoming = activeRouteSteps[currentStepIdx];
          document.getElementById("hud-instruction").textContent = upcoming.instruction;
          speakCantonese(upcoming.instruction);
        }
      }
    },
    null,
    { enableHighAccuracy: true, maximumAge: 2000 }
  );
}

function stopNavigation() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
  if (routePolyline && map) map.removeLayer(routePolyline);
  if (destMarker && map) map.removeLayer(destMarker);
  document.getElementById("stop-nav-btn").style.display = "none";
  document.getElementById("hud-status").textContent = "📍 導航已結束";
  document.getElementById("hud-metrics").textContent = "-- km · -- 分鐘";
  document.getElementById("hud-instruction").textContent = "揀選下方目的地或常用走廊，即刻自動規劃合法綠的路綫";
  document.getElementById("hud-warning").style.display = "none";
  speakCantonese("導航已結束");
}

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// =========================================================
// 4. 智能安裝提示偵測
// =========================================================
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
  setTimeout(() => { btn.textContent = "📋 一按複製此導航網址"; }, 3000);
}

// =========================================================
// 5. 落車附加費速算機邏輯
// =========================================================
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
