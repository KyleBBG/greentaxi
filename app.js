// 1. PWA Manifest 動態注入
(function initManifest() {
  const manifestData = {
    name: "新界的士（綠的）防禁區導航",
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
  if (manifestEl) {
    manifestEl.setAttribute("href", URL.createObjectURL(blob));
  }
})();

// 2. 顯示設定（字體大小與光暗模式記憶）
function setFontSize(size) {
  document.documentElement.setAttribute("data-font", size);
  localStorage.setItem("gtaxi_font", size);
  document.querySelectorAll(".font-switch .mini-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-font-size") === size);
  });
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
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
  const savedFont = localStorage.getItem("gtaxi_font") || "medium";
  const savedTheme = localStorage.getItem("gtaxi_theme") || "dark";
  setFontSize(savedFont);
  applyTheme(savedTheme);
})();

// 3. 分頁切換
function switchTab(tabName, btnEl) {
  document.querySelectorAll(".tab-content").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach((el) => el.classList.remove("active"));
  document.getElementById("tab-" + tabName).classList.add("active");
  btnEl.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 4. 全域 AI 問路抽屜開關（3 個分頁通用）
function toggleAiDrawer(forceState) {
  const drawer = document.getElementById("global-ai-drawer");
  const toggleBtn = document.getElementById("ai-drawer-toggle");
  if (!drawer || !toggleBtn) return;

  const shouldOpen = typeof forceState === "boolean" ? forceState : !drawer.classList.contains("open");
  drawer.classList.toggle("open", shouldOpen);
  toggleBtn.classList.toggle("active", shouldOpen);

  if (shouldOpen) {
    const originInput = document.getElementById("ai-origin");
    if (originInput) originInput.focus();
  }
}

// 5. 一鍵複製防禁區問路 Prompt 並開啟 Gemini（涵蓋全港綠的指定走廊＋純終點直達連結）
function copyAndOpenGemini() {
  const originInput = document.getElementById("ai-origin").value.trim();
  const destInput = document.getElementById("ai-dest").value.trim();
  const statusEl = document.getElementById("ai-status-msg");
  const btnEl = document.getElementById("ai-launch-btn");

  const originText = originInput || "【請輸入起點】";
  const destText = destInput || "【請輸入目的地】";
  const mapsUrl = destInput
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destInput)}&travelmode=driving`
    : "https://www.google.com/maps/dir/?api=1&destination=【目的地名稱】&travelmode=driving";

  const promptText = `我係香港新界的士（綠的）司機，嚴格遵守《道路交通（車輛構造及保養）規例》新界的士許可營業區及指定走廊法例：
• 嚴禁進入九龍及港島市區，全程唔經呈祥道、龍翔道、葵涌道、獅子山隧道、尖山隧道／青沙公路（九龍方向）、大老山隧道（九龍方向）、將軍澳隧道及將藍隧道。
• 市區邊緣只限跟足法例指定走廊及指定落客點：(1) 荃灣站只限西樓角路；(2) 青衣機鐵站只限經青荃橋或青衣北岸公路入青敬路（禁入青衣南面長青公路）；(3) 迪士尼、機場、港珠澳大橋只限經青馬大橋或屯赤隧道往返指定交匯處；(4) 坑口站（名成街）及將軍澳醫院只限由西貢經清水灣道＋影業路出入（禁入寶琳／調景嶺／將軍澳站）；(5) 威爾斯親王醫院及順利邨走廊只限指定路線通行，市區沿途嚴禁上落客。

起點：${originText}，終點：${destText}。

請用最簡潔、方便揸車睇嘅方式列出：
1) 法例可否直達及落客限制（如屬純市區禁區，請指明最接近嘅合法交界落客站）；
2) 避開所有市區禁區嘅最短合法幹道順序同關鍵分叉路牌；
3) 淨係俾 ${mapsUrl} 呢條純終點連結（千祈唔好加 waypoints 參數以免座標錯位兜路）。`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(promptText).catch(() => fallbackCopyText(promptText));
  } else {
    fallbackCopyText(promptText);
  }

  btnEl.textContent = "✅ 已複製指令！正在打開 Gemini...";
  statusEl.textContent = "💡 進入 Gemini 後，喺輸入框「長按 ➔ 貼上 ➔ 送出」即可！";

  setTimeout(() => {
    window.open("https://gemini.google.com/app", "_blank", "noopener");
    btnEl.textContent = "📋 一鍵複製指令 ➔ 打開 Gemini 問路";
  }, 450);
}

// 6. 智能安裝提示偵測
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
    navigator.clipboard.writeText(window.location.href).catch(() => fallbackCopyText(window.location.href));
  } else {
    fallbackCopyText(window.location.href);
  }
  btn.textContent = "✅ 已複製！請打開 Safari 或 Chrome 貼上";
  setTimeout(() => {
    btn.textContent = "📋 一按複製此導航網址";
  }, 3000);
}

// 7. 落車附加費速算機邏輯
const state = {
  luggage: 0,
  pet: 0,
  call: 0,
  tunnels: {}
};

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

  if (state.luggage > 0) {
    const cost = state.luggage * 6;
    total += cost;
    parts.push(`行李 ${state.luggage} 件 ($${cost})`);
  }
  if (state.pet > 0) {
    const cost = state.pet * 5;
    total += cost;
    parts.push(`動物 ${state.pet} 隻 ($${cost})`);
  }
  if (state.call > 0) {
    total += 5;
    parts.push("電召 ($5)");
  }
  Object.values(state.tunnels).forEach((t) => {
    total += t.fee;
    parts.push(t.label);
  });

  document.getElementById("calc-total").textContent = "HK$ " + total;
  document.getElementById("calc-breakdown").textContent =
    parts.length > 0 ? parts.join(" ＋ ") : "未選擇任何附加項目";
}

function resetCalc() {
  state.luggage = 0;
  state.pet = 0;
  state.call = 0;
  state.tunnels = {};
  ["luggage", "pet", "call"].forEach((k) => {
    document.getElementById("val-" + k).textContent = "0";
  });
  document.querySelectorAll(".toggle-chip").forEach((c) => c.classList.remove("selected"));
  renderCalc();
}
