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

// 5. 一鍵複製防禁區問路 Prompt 並開啟 Gemini（避免 waypoints 座標錯位兜路）
function copyAndOpenGemini() {
  const originInput = document.getElementById("ai-origin").value.trim();
  const destInput = document.getElementById("ai-dest").value.trim();
  const statusEl = document.getElementById("ai-status-msg");
  const btnEl = document.getElementById("ai-launch-btn");

  const originText = originInput || "【輸入目前位置／屋苑／地標】";
  const destText = destInput || "【輸入目的地／車站／醫院】";

  const promptText = `我係香港新界的士（綠的）司機，必須嚴格遵守《道路交通（車輛構造及保養）規例》及新界的士許可營業區法例。
我而家喺 ${originText}，要去 ${destText}。
請用最簡潔、方便我揸車睇嘅方式答我：
1. 【去唔去得】：確認目的地係咪新界的士許可區或合法指定走廊／落客點；如果唔去得，講明最接近嘅合法交界落客站。
2. 【最短合法路線（不兜路）】：列出由起點去終點最直接、車資最平嘅合法幹道順序，並用 ⚠️ 標明邊個分叉位最易行錯入市區禁區（例如尖山隧道、獅子山隧道、大老山隧道九龍方向、葵涌道、呈祥道、龍翔道、將軍澳隧道等），教我睇邊個路牌轉彎。
3. 【直接導航連結】：請只用純終點格式 https://www.google.com/maps/dir/?api=1&destination=目的地名稱&travelmode=driving 生成一條直達連結（千祈唔好加 waypoints 參數，以免座標插錯對面線導致兜路，我自己會跟住你第 2 點講嘅路牌轉入合法幹道）。`;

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

function fallbackCopyText(text) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand("copy");
  } catch (err) {
    console.error("Copy failed", err);
  }
  document.body.removeChild(textArea);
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
