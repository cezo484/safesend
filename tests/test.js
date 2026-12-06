import assert from "node:assert/strict";
import { keccak256Hex, parseUnits, runSafeSendCheck, toChecksumAddress, validateRpcUrl } from "../src/safesend.js";

const SENDER = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";
const RECIPIENT = "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359";
const TOKEN = "0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe";

function word(value) {
  return `0x${BigInt(value).toString(16).padStart(64, "0")}`;
}

function abiString(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const data = bytes.map((b) => b.toString(16).padStart(2, "0")).join("").padEnd(Math.ceil(bytes.length / 32) * 64, "0");
  return `0x${(32).toString(16).padStart(64, "0")}${bytes.length.toString(16).padStart(64, "0")}${data}`;
}

function fakeFetch({ chainId = "0x1237", recipientCode = "0x", nativeBalance = "0xde0b6b3a7640000", tokenBalance = 5000000n, malformed = false } = {}) {
  return async (_url, options) => {
    const body = JSON.parse(options.body);
    let result;
    if (malformed && body.method === "eth_chainId") result = "not-hex";
    else if (body.method === "eth_chainId") result = chainId;
    else if (body.method === "eth_blockNumber") result = "0x10";
    else if (body.method === "eth_getBlockByNumber") result = { number: "0x10", hash: `0x${"1".repeat(64)}`, timestamp: `0x${Math.floor(Date.now() / 1000).toString(16)}` };
    else if (body.method === "eth_getBalance") result = nativeBalance;
    else if (body.method === "eth_getCode") result = body.params[0].toLowerCase() === TOKEN.toLowerCase() ? "0x6000" : recipientCode;
    else if (body.method === "eth_call") {
      const data = body.params[0].data;
      if (data.startsWith("0x313ce567")) result = word(6);
      else if (data.startsWith("0x95d89b41")) result = abiString("SAFE");
      else if (data.startsWith("0x70a08231")) result = word(tokenBalance);
      else result = "0x";
    } else result = "0x";
    return { ok: true, status: 200, json: async () => ({ jsonrpc: "2.0", id: body.id, result }) };
  };
}

assert.equal(keccak256Hex(""), "c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470");
assert.equal(toChecksumAddress("0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"), SENDER);
assert.equal(parseUnits("1.25", 6), 1250000n);
assert.throws(() => parseUnits("1.234", 2), /decimal places/);
assert.throws(() => parseUnits("1e3", 18), /plain positive/);
assert.equal(validateRpcUrl("http://example.com").ok, false);
assert.equal(validateRpcUrl("https://user:pass@example.com").ok, false);

const ready = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: RECIPIENT, trustedSourceConfirmed: true, amount: "0.01" }, fakeFetch());
assert.equal(ready.verdict, "CAUTION"); // Robinhood has one public RPC in this build, so quorum is a warning.
assert.equal(ready.live.chainId, 4663);
assert.equal(ready.live.blockNumber, "16");

const missingConfirmation = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, amount: "0.01" }, fakeFetch());
assert.equal(missingConfirmation.verdict, "CAUTION");

const mismatchedConfirmation = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: SENDER, trustedSourceConfirmed: true, amount: "0.01" }, fakeFetch());
assert.equal(mismatchedConfirmation.verdict, "STOP");

const wrongChain = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: RECIPIENT, trustedSourceConfirmed: true, amount: "0.01" }, fakeFetch({ chainId: "0x1" }));
assert.equal(wrongChain.verdict, "STOP");

const contractRecipient = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: RECIPIENT, trustedSourceConfirmed: true, amount: "0.01" }, fakeFetch({ recipientCode: "0x6000" }));
assert.equal(contractRecipient.verdict, "CAUTION");

const tokenShort = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: RECIPIENT, trustedSourceConfirmed: true, token: TOKEN, amount: "10" }, fakeFetch({ tokenBalance: 5000000n }));
assert.equal(tokenShort.verdict, "STOP");
assert.equal(tokenShort.live.tokenSymbol, "SAFE");

const malformed = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: RECIPIENT, recipientConfirm: RECIPIENT, trustedSourceConfirmed: true, amount: "0.01" }, fakeFetch({ malformed: true }));
assert.equal(malformed.verdict, "STOP");

const badRecipient = await runSafeSendCheck({ networkId: "robinhood", sender: SENDER, recipient: "0x123", amount: "0.01" }, fakeFetch());
assert.equal(badRecipient.verdict, "STOP");

console.log("SafeSend tests passed: keccak, checksum, confirmation gates, amount parsing, RPC URL policy, snapshot/quorum warnings, ready/wrong-chain/contract/token/malformed flows.");
