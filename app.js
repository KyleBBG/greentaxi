// =========================================================
// 1. PWA Manifest 動態注入
// =========================================================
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
// 2. 顯示設定（字體大小與光暗模式記憶）
// =========================================================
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
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =========================================================
// 3. 逐步問答式導航邏輯（去程 / 回程完全分開）
// =========================================================
const WIZARD_DATA = {
  airport: {
    needRegion: true,
    question: "你而家喺邊區去機場？",
    sub: "新界東必須經城門隧道（嚴禁尖山），新界西直接行屯赤隧道",
    choices: [
      {
        title: "🟠 我喺【新界東】出發去機場",
        sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水",
        resultKey: "airport_east"
      },
      {
        title: "🟢 我喺【新界西】出發去機場",
        sub: "屯門 / 元朗 / 天水圍 / 深井",
        resultKey: "airport_west"
      }
    ]
  },
  hzmb: {
    needRegion: true,
    question: "你而家喺邊區去港珠澳大橋？",
    sub: "揀啱出發區，避免誤入九龍或青衣南面禁區",
    choices: [
      {
        title: "🟠 我喺【新界東】出發去大橋",
        sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水",
        resultKey: "hzmb_east"
      },
      {
        title: "🟢 我喺【新界西】出發去大橋",
        sub: "屯門 / 元朗 / 天水圍",
        resultKey: "hzmb_west"
      }
    ]
  },
  disney: {
    needRegion: true,
    question: "你而家喺邊區去迪士尼樂園？",
    sub: "新界東必須經城門隧道，新界西直接行屯赤隧道",
    choices: [
      {
        title: "🟠 我喺【新界東】出發去迪士尼",
        sub: "沙田 / 馬鞍山 / 大埔 / 粉嶺 / 上水",
        resultKey: "disney_east"
      },
      {
        title: "🟢 我喺【新界西】出發去迪士尼",
        sub: "屯門 / 元朗 / 天水圍",
        resultKey: "disney_west"
      }
    ]
  },
  tsingyi: {
    needRegion: true,
    question: "你而家喺邊區去青衣機鐵站？",
    sub: "只限由北面青荃橋或青衣北岸公路入青敬路",
    choices: [
      {
        title: "🟠 我喺【新界東】出發去青衣站",
        sub: "沙田 / 大埔 / 北區（經城門＋青荃橋）",
        resultKey: "tsingyi_east"
      },
      {
        title: "🟢 我喺【新界西】出發去青衣站",
        sub: "屯門 / 元朗 / 天水圍（經汀九橋＋青衣北岸）",
        resultKey: "tsingyi_west"
      }
    ]
  },
  tsuenwan: {
    needRegion: true,
    question: "你而家喺邊區去荃灣站？",
    sub: "只限西樓角路指定綠的站落客",
    choices: [
      {
        title: "🟠 我喺【新界東】出發去荃灣站",
        sub: "沙田 / 大埔 / 北區（必須經城門隧道）",
        resultKey: "tsuenwan_east"
      },
      {
        title: "🟢 我喺【新界西】出發去荃灣站",
        sub: "屯門 / 元朗 / 深井（屯門公路直落）",
        resultKey: "tsuenwan_west"
      }
    ]
  },
  return_trip: {
    needRegion: true,
    question: "🔙 你剛喺邊度落完客，要出返嚟？",
    sub: "回程切勿直接搜下個目的地，先跟出車掣返合法幹道",
    choices: [
      {
        title: "🏥 將軍澳醫院 / 坑口站 ➔ 出返新界",
        sub: "必先經影業路＋清水灣道返西貢（嚴禁將隧／九龍）",
        resultKey: "ret_tko"
      },
      {
        title: "✈️ 機場 / 迪士尼 / 大橋 ➔ 返【新界東】",
        sub: "經青馬＋汀九橋＋城門隧道（嚴禁尖山／獅隧）",
        resultKey: "ret_airport_east"
      },
      {
        title: "✈️ 機場 / 迪士尼 / 大橋 ➔ 返【新界西】",
        sub: "經屯門赤鱲角隧道直返屯門／元朗（$0 免費）",
        resultKey: "ret_airport_west"
      },
      {
        title: "🚇 青衣機鐵站 / 荃灣站 ➔ 返【新界東】",
        sub: "經青荃橋／象鼻山路入城門隧道（禁入葵涌道／長青）",
        resultKey: "ret_tw_ty_east"
      },
      {
        title: "🚇 青衣機鐵站 / 荃灣站 ➔ 返【新界西】",
        sub: "經青衣北岸公路／青山公路上屯門公路",
        resultKey: "ret_tw_ty_west"
      }
    ]
  },
  tko: {
    needRegion: false,
    resultKey: "tko_all"
  },
  borders: {
    needRegion: false,
    resultKey: "borders_all"
  },
  hospitals: {
    needRegion: false,
    resultKey: "hospitals_all"
  }
};

const ROUTE_RESULTS = {
  airport_east: {
    title: "✈️ 新界東 ➔ 香港國際機場（去程）",
    alert: "⚠️ 嚴禁行尖山隧道／獅子山隧道！必須先跟【第 1 步】入城門隧道，過咗收費廣場先撳【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道，過隧道後再撳下面第 2 步", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】過隧道後 ➔ 直達機場落客區", sub: "自動順行象鼻山＋汀九橋＋青馬大橋", dest: "香港國際機場一號客運大樓落客區", color: "btn-green", badge: "②" }
    ]
  },
  airport_west: {
    title: "✈️ 新界西 ➔ 香港國際機場（去程）",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道（隧道費 $0 免費，切勿誤收乘客隧道費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 香港國際機場落客區", sub: "建議開啟 Google Maps「避開收費道路」鎖行屯赤隧道", dest: "香港國際機場一號客運大樓落客區", color: "btn-green", badge: "➔" }
    ]
  },
  hzmb_east: {
    title: "🌉 新界東 ➔ 港珠澳大橋口岸（去程）",
    alert: "⚠️ 嚴禁行尖山隧道！先跟【第 1 步】入城門隧道，過咗收費廣場先撳【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道，過隧道後再撳下面第 2 步", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】過隧道後 ➔ 港珠澳大橋口岸", sub: "自動經青衣北岸＋青馬大橋＋順朗路直達", dest: "港珠澳大橋香港口岸的士落客區", color: "btn-green", badge: "②" }
    ]
  },
  hzmb_west: {
    title: "🌉 新界西 ➔ 港珠澳大橋口岸（去程）",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道＋順朗路（隧道費 $0 免費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 港珠澳大橋香港口岸", sub: "建議開啟「避開收費道路」鎖行免費屯赤隧道", dest: "港珠澳大橋香港口岸的士落客區", color: "btn-green", badge: "➔" }
    ]
  },
  disney_east: {
    title: "🎢 新界東 ➔ 香港迪士尼樂園（去程）",
    alert: "⚠️ 嚴禁行尖山隧道！先跟【第 1 步】入城門隧道，過咗收費廣場先撳【第 2 步】。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "鎖死行城門隧道，過隧道後再撳下面第 2 步", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】過隧道後 ➔ 迪士尼樂園", sub: "自動經汀九橋＋青馬大橋直達幻想道交匯處", dest: "香港迪士尼樂園的士站", color: "btn-purple", badge: "②" }
    ]
  },
  disney_west: {
    title: "🎢 新界西 ➔ 香港迪士尼樂園（去程）",
    alert: "✅ 全程合法直達！經屯門赤鱲角隧道＋北大嶼山公路（隧道費 $0 免費）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 香港迪士尼樂園的士站", sub: "建議開啟「避開收費道路」鎖行免費屯赤隧道", dest: "香港迪士尼樂園的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tsingyi_east: {
    title: "🚇 新界東 ➔ 青衣機鐵站（去程）",
    alert: "⚠️ 嚴禁行青衣南面長青公路！必須跟足 ① ➔ ② ➔ ③ 經城門隧道及北面青荃橋入青敬路。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "防入尖山隧道，過隧道後撳第 2 步", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】過城門後 ➔ 青荃橋", sub: "鎖死由北面青荃橋入青衣（禁入長青公路）", dest: "青荃橋", color: "btn-orange", badge: "②" },
      { label: "【第 3 步】過橋後 ➔ 青衣站青敬路的士站", sub: "只限青敬路指定綠的站上落客", dest: "青衣站青敬路的士站", color: "btn-purple", badge: "③" }
    ]
  },
  tsingyi_west: {
    title: "🚇 新界西 ➔ 青衣機鐵站（去程）",
    alert: "⚠️ 嚴禁行青衣南面長青公路！必須經汀九橋＋青衣北岸公路入青敬路指定站。",
    safe: false,
    buttons: [
      { label: "一撳直達 ➔ 青衣站青敬路的士站", sub: "留意路牌跟「青衣北岸公路」行，只限青敬路落客", dest: "青衣站青敬路的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tsuenwan_east: {
    title: "🚇 新界東 ➔ 荃灣站（去程）",
    alert: "⚠️ 切勿誤入葵涌道！先過城門隧道，沿象鼻山路直落西樓角路指定綠的站。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道", sub: "防入尖山隧道，過隧道後撳第 2 步", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】過城門後 ➔ 荃灣站西樓角路", sub: "只限西樓角路指定綠的站上落客", dest: "荃灣站西樓角路的士站", color: "btn-purple", badge: "②" }
    ]
  },
  tsuenwan_west: {
    title: "🚇 新界西 ➔ 荃灣站（去程）",
    alert: "✅ 沿屯門公路直落荃灣，只限西樓角路指定綠的站上落（切勿過界入葵涌道）。",
    safe: true,
    buttons: [
      { label: "一撳直達 ➔ 荃灣站西樓角路的士站", sub: "屯門公路／青山公路直達指定落客區", dest: "荃灣站西樓角路的士站", color: "btn-purple", badge: "➔" }
    ]
  },
  tko_all: {
    title: "🏥 將軍澳醫院 ＆ 坑口站（去程）",
    alert: "🚨 最高危禁區邊緣！嚴禁行將軍澳隧道或經九龍！無論由邊區出發，必須跟足下面順序經「西貢 ➔ 清水灣道 ➔ 影業路」入去。",
    safe: false,
    buttons: [
      { label: "【第 1 步】無論邊區出發 ➔ 先去西貢市中心", sub: "新界東/西均經馬鞍山＋西沙路入西貢（禁九龍）", dest: "西貢市中心", color: "btn-orange", badge: "①" },
      { label: "【第 2 步】到西貢後 ➔ 清水灣道＋影業路", sub: "沿西貢公路＋清水灣道落斜直入影業路（禁入寶琳）", dest: "影業路", color: "btn-orange", badge: "②" },
      { label: "【第 3 步 A】到影業路後 ➔ 將軍澳醫院", sub: "由影業路轉入寶寧里直達醫院的士站", dest: "將軍澳醫院的士站", color: "btn-purple", badge: "③A" },
      { label: "【第 3 步 B】到影業路後 ➔ 坑口站名成街", sub: "只限名成街指定站上落客", dest: "坑口站名成街的士站", color: "btn-purple", badge: "③B" }
    ]
  },
  ret_tko: {
    title: "🔙 將軍澳醫院 / 坑口 ➔ 出返新界（回程）",
    alert: "🚨 嚴禁行將軍澳隧道或經九龍！必須先經影業路＋清水灣道返西貢市中心，到西貢後先可以自由導航去其他區。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 返西貢市中心", sub: "沿影業路＋清水灣道＋西貢公路出西貢（到西貢先再搜下個目的地）", dest: "西貢市中心", color: "btn-orange", badge: "①" }
    ]
  },
  ret_airport_east: {
    title: "🔙 機場 / 迪士尼 / 大橋 ➔ 返新界東（回程）",
    alert: "⚠️ 嚴禁行尖山隧道或獅子山隧道！先撳第 1 步返城門隧道，過咗隧道先再搜沙田／大埔／北區目的地。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "順行青馬＋汀九橋＋象鼻山入城門隧道（過隧道先搜目的地）", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" }
    ]
  },
  ret_airport_west: {
    title: "🔙 機場 / 迪士尼 / 大橋 ➔ 返新界西（回程）",
    alert: "✅ 經屯門赤鱲角隧道（$0 免費）直返新界西，建議開「避開收費道路」後直接搜乘客新界西目的地。",
    safe: true,
    buttons: [
      { label: "示例：經屯赤隧道 ➔ 屯門市中心", sub: "或直接喺 Google Maps 開「避開收費」輸入新界西目的地", dest: "屯門市中心", color: "btn-green", badge: "➔" }
    ]
  },
  ret_tw_ty_east: {
    title: "🔙 青衣站 / 荃灣站 ➔ 返新界東（回程）",
    alert: "⚠️ 切勿誤入葵涌道或青衣南面長青公路！先撳第 1 步上城門隧道，過咗隧道先再搜新界東目的地。",
    safe: false,
    buttons: [
      { label: "【第 1 步】先撳呢度 ➔ 城門隧道收費廣場", sub: "青衣站經青荃橋；荃灣站經象鼻山路入城門隧道", dest: "城門隧道收費廣場", color: "btn-orange", badge: "①" }
    ]
  },
  ret_tw_ty_west: {
    title: "🔙 青衣站 / 荃灣站 ➔ 返新界西（回程）",
    alert: "✅ 青衣站經「青衣北岸公路＋汀九橋」；荃灣站經「青山公路」上屯門公路，可直接搜新界西目的地。",
    safe: true,
    buttons: [
      { label: "示例：直上屯門公路 ➔ 屯門市中心", sub: "已過禁區風險位，可直接喺 Google Maps 搜新界西任何屋苑", dest: "屯門市中心", color: "btn-green", badge: "➔" }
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

function pickCategory(catKey) {
  const cat = WIZARD_DATA[catKey];
  if (!cat) return;

  if (!cat.needRegion) {
    showStep3(cat.resultKey);
    return;
  }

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
    btn.onclick = () => showStep3(c.resultKey);
    optionsContainer.appendChild(btn);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showStep3(resultKey) {
  const res = ROUTE_RESULTS[resultKey];
  if (!res) return;

  document.getElementById("wizard-step-1").style.display = "none";
  document.getElementById("wizard-step-2").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "block";

  document.getElementById("step3-title").textContent = res.title;

  const alertBox = document.getElementById("step3-alert");
  alertBox.textContent = res.alert;
  alertBox.className = res.safe ? "route-alert-box safe-alert" : "route-alert-box";

  const btnContainer = document.getElementById("step3-buttons");
  btnContainer.innerHTML = "";
  res.buttons.forEach((b) => {
    const a = document.createElement("a");
    a.className = `nav-btn ${b.color}`;
    a.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.dest)}&travelmode=driving`;
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `
      <div class="btn-top"><span>${b.label}</span><span class="arrow">${b.badge}</span></div>
      <div class="btn-sub">${b.sub}</div>
    `;
    btnContainer.appendChild(a);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetWizard() {
  document.getElementById("wizard-step-2").style.display = "none";
  document.getElementById("wizard-step-3").style.display = "none";
  document.getElementById("wizard-step-1").style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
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
  setTimeout(() => { btn.textContent = "📋 一按複製此網址"; }, 3000);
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
