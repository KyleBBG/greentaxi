// 1. 字體大小與光暗模式初始化及切換
const STORAGE_THEME_KEY = 'nt_taxi_theme';
const STORAGE_FONT_KEY = 'nt_taxi_font';

function applySavedPreferences() {
  const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) || 'dark';
  const savedFont = localStorage.getItem(STORAGE_FONT_KEY) || 'medium';
  setTheme(savedTheme, false);
  setFontSize(savedFont, false);
}

function setTheme(theme, save = true) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle-btn');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  if (theme === 'light') {
    btn.innerText = '🌙 暗';
    if (metaTheme) metaTheme.setAttribute('content', '#f1f5f9');
  } else {
    btn.innerText = '☀️ 光';
    if (metaTheme) metaTheme.setAttribute('content', '#0f172a');
  }

  if (save) {
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  setTheme(current === 'dark' ? 'light' : 'dark');
}

function setFontSize(size, save = true) {
  document.documentElement.setAttribute('data-font', size);
  document.querySelectorAll('[data-font-size]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-font-size') === size);
  });
  if (save) {
    localStorage.setItem(STORAGE_FONT_KEY, size);
  }
}

// 2. 3 大分頁切換
function switchTab(tabId, btnEl) {
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach((el) => el.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  btnEl.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 3. 落車附加費速算機
const calcState = {
  luggage: 0,
  pet: 0,
  call: 0,
  tunnels: {}
};

function changeCount(type, delta) {
  calcState[type] = Math.max(0, calcState[type] + delta);
  document.getElementById('val-' + type).innerText = calcState[type];
  renderCalc();
}

function toggleTunnel(id, price, label) {
  const chip = document.getElementById('chip-' + id);
  if (calcState.tunnels[id]) {
    delete calcState.tunnels[id];
    chip.classList.remove('selected');
  } else {
    calcState.tunnels[id] = { price, label };
    chip.classList.add('selected');
  }
  renderCalc();
}

function renderCalc() {
  let total = 0;
  const parts = [];

  if (calcState.luggage > 0) {
    const sub = calcState.luggage * 6;
    total += sub;
    parts.push(`行李 ${calcState.luggage} 件 ($${sub})`);
  }
  if (calcState.pet > 0) {
    const sub = calcState.pet * 5;
    total += sub;
    parts.push(`動物 ${calcState.pet} 隻 ($${sub})`);
  }
  if (calcState.call > 0) {
    const sub = calcState.call * 5;
    total += sub;
    parts.push(`電召 ($${sub})`);
  }

  Object.values(calcState.tunnels).forEach((t) => {
    total += t.price;
    parts.push(t.label);
  });

  document.getElementById('calc-total').innerText = `HK$ ${total}`;
  document.getElementById('calc-breakdown').innerText =
    parts.length > 0 ? parts.join(' ＋ ') : '未選擇任何附加項目';
}

function resetCalc() {
  calcState.luggage = 0;
  calcState.pet = 0;
  calcState.call = 0;
  calcState.tunnels = {};
  document.getElementById('val-luggage').innerText = '0';
  document.getElementById('val-pet').innerText = '0';
  document.getElementById('val-call').innerText = '0';
  document.querySelectorAll('.toggle-chip').forEach((el) => el.classList.remove('selected'));
  renderCalc();
}

// 4. PWA Manifest 與一鍵安裝提示
function initInstallBanner() {
  const manifestData = {
    name: '新界的士防禁區導航',
    short_name: '綠的導航',
    start_url: window.location.href,
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [{
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%23047857'/><text x='50' y='64' font-size='52' text-anchor='middle' fill='white'>🚖</text></svg>",
      sizes: '192x192',
      type: 'image/svg+xml'
    }]
  };
  const manifestBlob = new Blob([JSON.stringify(manifestData)], { type: 'application/manifest+json' });
  document.getElementById('pwa-manifest').setAttribute('href', URL.createObjectURL(manifestBlob));

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isInApp = /WhatsApp|FBAN|FBAV|Instagram|Line|MicroMessenger/i.test(ua);

  const banner = document.getElementById('install-banner');
  const androidBtn = document.getElementById('android-install-btn');
  const iosGuide = document.getElementById('ios-install-guide');
  const inappGuide = document.getElementById('inapp-guide');

  if (!isStandalone) {
    if (isInApp) {
      banner.style.display = 'block';
      inappGuide.style.display = 'block';
    } else if (isIOS) {
      banner.style.display = 'block';
      iosGuide.style.display = 'block';
    }
  }

  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone) {
      banner.style.display = 'block';
      androidBtn.style.display = 'block';
      inappGuide.style.display = 'none';
    }
  });

  androidBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      banner.style.display = 'none';
    }
    deferredPrompt = null;
  });
}

function copyPageUrl(btn) {
  navigator.clipboard.writeText(window.location.href).then(() => {
    const originalText = btn.innerText;
    btn.innerText = '✅ 已複製網址！請貼去 Safari / Chrome 打開';
    btn.style.backgroundColor = '#34d399';
    setTimeout(() => {
      btn.innerText = originalText;
      btn.style.backgroundColor = '#f8fafc';
    }, 3000);
  });
}

applySavedPreferences();
initInstallBanner();
