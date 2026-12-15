// 5. 一鍵複製防禁區問路 Prompt 並開啟 Gemini（修正版：避免 waypoints 座標錯位兜路）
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
