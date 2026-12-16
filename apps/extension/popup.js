const status = document.getElementById("status");
const feedback = document.getElementById("feedback");
const form = document.getElementById("pair-form");
const reconnect = document.getElementById("reconnect");

const code = document.getElementById("code");
code.addEventListener("invalid", () => {
  feedback.textContent = "请输入六位数字配对码";
});
code.addEventListener("input", () => { feedback.textContent = ""; });

function refresh() {
  chrome.runtime.sendMessage({ type: "status" }, (response) => {
    if (!feedback.textContent && response?.pairingError) feedback.textContent = response.pairingError;
    if (response?.paired) {
      status.className = response.connected ? "status online" : "status warning";
      status.textContent = response.connected ? "已连接本地工作台" : "已配对，正在重连";
      form.hidden = true; reconnect.hidden = false;
    } else { status.className = response?.pairingError ? "status warning" : "status"; status.textContent = response?.pairingError ? "配对已失效" : "尚未配对"; form.hidden = false; reconnect.hidden = true; }
  });
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  feedback.textContent = "正在配对";
  const submitted = code.value;
  chrome.runtime.sendMessage({ type: "pair", code: submitted }, (response) => {
    const failed = chrome.runtime.lastError || !response;
    if (code.value !== submitted) return;
    feedback.textContent = failed ? "无法连接，请检查本地工作台" : response.ok ? "配对成功" :
      response.error === "Failed to fetch" ? "工作台离线，请先启动本地服务" : response.error || "配对失败";
    if (!failed) refresh();
  });
});
reconnect.addEventListener("click", () => chrome.runtime.sendMessage({ type: "reconnect" }, () => { feedback.textContent = "已请求重新连接"; setTimeout(refresh, 600); }));
refresh();
