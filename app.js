import { NETWORKS, runSafeSendCheck, summarizeResult } from "./src/safesend.js";

const form = document.querySelector("#checkForm");
const networkId = document.querySelector("#networkId");
const rpcUrl = document.querySelector("#rpcUrl");
const sender = document.querySelector("#sender");
const recipient = document.querySelector("#recipient");
const recipientConfirm = document.querySelector("#recipientConfirm");
const trustedSourceConfirmed = document.querySelector("#trustedSourceConfirmed");
const token = document.querySelector("#token");
const amount = document.querySelector("#amount");
const resultTitle = document.querySelector("#resultTitle");
const statusLine = document.querySelector("#statusLine");
const score = document.querySelector("#score");
const checks = document.querySelector("#checks");
const summary = document.querySelector("#summary");
const copyBtn = document.querySelector("#copyBtn");
const exampleBtn = document.querySelector("#exampleBtn");
const explorerLink = document.querySelector("#explorerLink");
const submitBtn = form.querySelector("button[type='submit']");

for (const network of NETWORKS) {
  const option = document.createElement("option");
  option.value = network.id;
  option.textContent = `${network.name} (${network.chainId})`;
  networkId.append(option);
}

function setStatus(text) {
  statusLine.textContent = text;
}

function renderChecks(items) {
  checks.replaceChildren();
  for (const item of items) {
    const li = document.createElement("li");
    li.className = item.status;
    const strong = document.createElement("strong");
    strong.textContent = `${item.status.toUpperCase()} — ${item.label}`;
    const span = document.createElement("span");
    span.textContent = item.detail;
    li.append(strong, span);
    checks.append(li);
  }
}

function renderResult(result) {
  resultTitle.textContent = result.verdict;
  score.textContent = `${result.score}`;
  const liveText = result.live.live ? `Live RPC checked at ${result.live.checkedAt}.` : "Live RPC verification did not complete.";
  setStatus(`${liveText} Network: ${result.network.name}.`);
  renderChecks(result.checks);
  summary.value = summarizeResult(result);
  if (result.recipient.checksum && result.network.explorer) {
    explorerLink.href = `${result.network.explorer}/address/${result.recipient.checksum}`;
    explorerLink.classList.remove("hidden");
  } else {
    explorerLink.removeAttribute("href");
    explorerLink.classList.add("hidden");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitBtn.disabled = true;
  resultTitle.textContent = "Checking";
  score.textContent = "--";
  setStatus("Running local checks and read-only RPC checks.");
  renderChecks([]);
  summary.value = "";
  try {
    const result = await runSafeSendCheck({
      networkId: networkId.value,
      rpcUrl: rpcUrl.value,
      sender: sender.value,
      recipient: recipient.value,
      recipientConfirm: recipientConfirm.value,
      trustedSourceConfirmed: trustedSourceConfirmed.checked,
      token: token.value,
      amount: amount.value
    });
    renderResult(result);
  } catch {
    resultTitle.textContent = "STOP";
    score.textContent = "0";
    setStatus("The check failed safely. No transaction was sent.");
    renderChecks([{ status: "fail", label: "SafeSend", detail: "Unexpected checker error. Do not send until the inputs are reviewed." }]);
    summary.value = "SafeSend verdict: STOP\nUnexpected checker error. No transaction was sent.";
  } finally {
    submitBtn.disabled = false;
  }
});

exampleBtn.addEventListener("click", () => {
  networkId.value = "robinhood";
  rpcUrl.value = "";
  sender.value = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";
  recipient.value = "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359";
  recipientConfirm.value = recipient.value;
  trustedSourceConfirmed.checked = true;
  token.value = "";
  amount.value = "0.01";
  setStatus("Example filled. Run the check to verify it live.");
});

copyBtn.addEventListener("click", async () => {
  if (!summary.value) return;
  try {
    await navigator.clipboard.writeText(summary.value);
    setStatus("Summary copied.");
  } catch {
    summary.select();
    setStatus("Summary selected. Copy it manually.");
  }
});
