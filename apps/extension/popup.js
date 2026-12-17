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

const probe = document.querySelector("#probe");
probe.onclick = async () => {
  const output = document.querySelector("#probe-result");
  output.textContent = "正在检查本机训练站…";
  probe.disabled = true;
  const timeout = new Promise(resolve => setTimeout(()=>resolve(null),3500));
  const result = await Promise.race([timeout, chrome.runtime.sendMessage({type:"training-probe"}).catch(()=>null)]);
  const station = !result || result.problem ? "未取得状态，请重新加载扩展" :
    !result.count ? "未打开，请访问 127.0.0.1:8787/mock/" :
    result.count>1 ? "有多个训练站，请只保留一个" :
    result.stopped ? "正在验证，停止操作并转人工" :
    result.ready ? "本机页面已响应" : "页面未就绪，请刷新训练站";
  output.replaceChildren(...[
    "弹窗 · 已响应",
    "扩展后台 · "+(result?"已响应":"连接中断，请重新加载"),
    "训练站 · "+station,
    "工作台通道 · "+(!result||result.problem?"未核对":result.channel?"已连接，请在账号中心核对心跳":"未连接，请检查本机服务和配对状态"),
  ].map(text=>{const line=document.createElement("div");line.textContent=text;return line;}));
  probe.disabled = false;
};
