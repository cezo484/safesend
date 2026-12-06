export const NETWORKS = [
  { id: "robinhood", name: "Robinhood Chain", chainId: 4663, symbol: "ETH", rpc: "https://rpc.mainnet.chain.robinhood.com", rpcs: ["https://rpc.mainnet.chain.robinhood.com"], explorer: "https://robinhoodchain.blockscout.com" },
  { id: "ethereum", name: "Ethereum", chainId: 1, symbol: "ETH", rpc: "https://ethereum-rpc.publicnode.com", rpcs: ["https://ethereum-rpc.publicnode.com", "https://cloudflare-eth.com"], explorer: "https://etherscan.io" },
  { id: "base", name: "Base", chainId: 8453, symbol: "ETH", rpc: "https://mainnet.base.org", rpcs: ["https://mainnet.base.org", "https://base-rpc.publicnode.com"], explorer: "https://basescan.org" },
  { id: "arbitrum", name: "Arbitrum One", chainId: 42161, symbol: "ETH", rpc: "https://arb1.arbitrum.io/rpc", rpcs: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-rpc.publicnode.com"], explorer: "https://arbiscan.io" },
  { id: "optimism", name: "Optimism", chainId: 10, symbol: "ETH", rpc: "https://mainnet.optimism.io", rpcs: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"], explorer: "https://optimistic.etherscan.io" },
  { id: "polygon", name: "Polygon", chainId: 137, symbol: "POL", rpc: "https://polygon-rpc.com", rpcs: ["https://polygon-rpc.com", "https://polygon-bor-rpc.publicnode.com"], explorer: "https://polygonscan.com" },
  { id: "bnb", name: "BNB Chain", chainId: 56, symbol: "BNB", rpc: "https://bsc-dataseed.binance.org", rpcs: ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com"], explorer: "https://bscscan.com" },
  { id: "avalanche", name: "Avalanche", chainId: 43114, symbol: "AVAX", rpc: "https://api.avax.network/ext/bc/C/rpc", rpcs: ["https://api.avax.network/ext/bc/C/rpc", "https://avalanche-c-chain-rpc.publicnode.com"], explorer: "https://snowtrace.io" }
];

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const HEX_QUANTITY_RE = /^0x[0-9a-fA-F]+$/;
const HEX_DATA_RE = /^0x(?:[0-9a-fA-F]{2})*$/;
const MAX_RPC_RESULT_CHARS = 200000;
const SELECTORS = {
  decimals: "0x313ce567",
  symbol: "0x95d89b41",
  balanceOf: "0x70a08231"
};

const MASK64 = (1n << 64n) - 1n;
const KECCAK_RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n
];
const KECCAK_ROTC = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14, 27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44];
const KECCAK_PILN = [10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4, 15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1];

function rotl64(value, shift) {
  const s = BigInt(shift % 64);
  return ((value << s) | (value >> (64n - s))) & MASK64;
}

function keccakF(state) {
  for (let round = 0; round < 24; round += 1) {
    const bc = new Array(5);
    for (let i = 0; i < 5; i += 1) {
      bc[i] = state[i] ^ state[i + 5] ^ state[i + 10] ^ state[i + 15] ^ state[i + 20];
    }
    for (let i = 0; i < 5; i += 1) {
      const t = bc[(i + 4) % 5] ^ rotl64(bc[(i + 1) % 5], 1);
      for (let j = 0; j < 25; j += 5) state[j + i] = (state[j + i] ^ t) & MASK64;
    }
    let t = state[1];
    for (let i = 0; i < 24; i += 1) {
      const j = KECCAK_PILN[i];
      const bc0 = state[j];
      state[j] = rotl64(t, KECCAK_ROTC[i]);
      t = bc0;
    }
    for (let j = 0; j < 25; j += 5) {
      for (let i = 0; i < 5; i += 1) bc[i] = state[j + i];
      for (let i = 0; i < 5; i += 1) {
        state[j + i] = (state[j + i] ^ ((~bc[(i + 1) % 5]) & bc[(i + 2) % 5])) & MASK64;
      }
    }
    state[0] = (state[0] ^ KECCAK_RC[round]) & MASK64;
  }
}

export function keccak256Hex(text) {
  const input = new TextEncoder().encode(String(text));
  const rate = 136;
  const state = new Array(25).fill(0n);
  let offset = 0;
  while (offset + rate <= input.length) {
    for (let i = 0; i < rate; i += 1) {
      const lane = i >> 3;
      state[lane] ^= BigInt(input[offset + i]) << BigInt((i & 7) * 8);
    }
    keccakF(state);
    offset += rate;
  }
  const block = new Uint8Array(rate);
  block.set(input.subarray(offset));
  block[input.length - offset] = 0x01;
  block[rate - 1] |= 0x80;
  for (let i = 0; i < rate; i += 1) {
    const lane = i >> 3;
    state[lane] ^= BigInt(block[i]) << BigInt((i & 7) * 8);
  }
  keccakF(state);
  let out = "";
  for (let i = 0; i < 32; i += 1) {
    const lane = i >> 3;
    const byte = Number((state[lane] >> BigInt((i & 7) * 8)) & 0xffn);
    out += byte.toString(16).padStart(2, "0");
  }
  return out;
}

export function isValidAddress(value) {
  return typeof value === "string" && ADDRESS_RE.test(value.trim());
}

export function toChecksumAddress(value) {
  if (!isValidAddress(value)) return null;
  const lower = value.trim().slice(2).toLowerCase();
  const hash = keccak256Hex(lower);
  let out = "0x";
  for (let i = 0; i < lower.length; i += 1) {
    out += Number.parseInt(hash[i], 16) >= 8 ? lower[i].toUpperCase() : lower[i];
  }
  return out;
}

export function inspectAddress(value, label) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return { ok: false, empty: true, label, detail: `${label} is empty.` };
  if (!isValidAddress(raw)) return { ok: false, empty: false, label, detail: `${label} is not a 42-character EVM address.` };
  const checksum = toChecksumAddress(raw);
  const lower = raw.toLowerCase();
  const isZero = lower === ZERO_ADDRESS;
  const mixedCase = raw !== lower && raw !== `0x${raw.slice(2).toUpperCase()}`;
  const checksumOk = !mixedCase || raw === checksum;
  return {
    ok: !isZero && checksumOk,
    empty: false,
    label,
    raw,
    lower,
    checksum,
    isZero,
    mixedCase,
    checksumOk,
    detail: isZero ? `${label} is the zero address.` : checksumOk ? `${label} format and checksum are valid.` : `${label} checksum does not match EIP-55.`
  };
}

export function parseUnits(amount, decimals) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) throw new Error("Decimals must be an integer from 0 to 255.");
  const text = typeof amount === "string" ? amount.trim() : "";
  if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text)) throw new Error("Amount must be a plain positive decimal number.");
  const [whole, fraction = ""] = text.split(".");
  if (fraction.length > decimals) throw new Error(`Amount has more than ${decimals} decimal places.`);
  const value = BigInt(whole) * (10n ** BigInt(decimals)) + BigInt(fraction.padEnd(decimals, "0") || "0");
  if (value <= 0n) throw new Error("Amount must be greater than zero.");
  return value;
}

export function formatUnits(value, decimals) {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const fraction = (abs % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toString()}${fraction ? `.${fraction}` : ""}`;
}

export function validateRpcUrl(value) {
  let url;
  try {
    url = new URL(String(value ?? "").trim());
  } catch {
    return { ok: false, detail: "RPC URL is not valid." };
  }
  const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !localHttp) return { ok: false, detail: "RPC URL must use HTTPS, except local development hosts." };
  if (url.username || url.password) return { ok: false, detail: "RPC URL must not contain credentials." };
  return { ok: true, url: url.href, detail: "RPC URL format is valid." };
}

function check(id, label, status, detail) {
  return { id, label, status, detail };
}

function scoreFromChecks(checks) {
  let score = 100;
  for (const item of checks) {
    if (item.status === "fail") score -= 40;
    if (item.status === "warn") score -= 12;
  }
  return Math.max(0, score);
}

function verdictFromChecks(checks) {
  if (checks.some((item) => item.status === "fail")) return "STOP";
  if (checks.some((item) => item.status === "warn")) return "CAUTION";
  return "READY";
}

function parseHexQuantity(result, label) {
  if (typeof result !== "string" || !HEX_QUANTITY_RE.test(result)) throw new Error(`${label} returned malformed hex quantity.`);
  return BigInt(result);
}

function parseHexData(result, label) {
  if (typeof result !== "string" || !HEX_DATA_RE.test(result) || result.length > MAX_RPC_RESULT_CHARS) {
    throw new Error(`${label} returned malformed or oversized hex data.`);
  }
  return result;
}

function decodeUint(result, label) {
  const data = parseHexData(result, label);
  if (data.length !== 66) throw new Error(`${label} returned malformed uint data.`);
  return BigInt(data);
}

function decodeSymbol(result) {
  const data = parseHexData(result, "symbol()");
  const hex = data.slice(2);
  let text = "";
  if (hex.length >= 128) {
    const offset = Number(BigInt(`0x${hex.slice(0, 64)}`));
    const lengthAt = offset * 2;
    if (lengthAt + 64 <= hex.length) {
      const len = Number(BigInt(`0x${hex.slice(lengthAt, lengthAt + 64)}`));
      const start = lengthAt + 64;
      const end = start + len * 2;
      if (len >= 0 && len <= 64 && end <= hex.length) {
        const bytes = [];
        for (let i = start; i < end; i += 2) bytes.push(Number.parseInt(hex.slice(i, i + 2), 16));
        text = new TextDecoder().decode(new Uint8Array(bytes));
      }
    }
  }
  if (!text && hex.length === 64) {
    const bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      const byte = Number.parseInt(hex.slice(i, i + 2), 16);
      if (byte !== 0) bytes.push(byte);
    }
    text = new TextDecoder().decode(new Uint8Array(bytes));
  }
  return text.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 32);
}

async function rpcCall(rpcUrl, method, params, fetchImpl, timeoutMs = 6000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  let response;
  try {
    response = await fetchImpl(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller?.signal
    });
  } catch {
    throw new Error(`RPC ${method} request failed.`);
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!response?.ok) throw new Error(`RPC ${method} failed with HTTP ${response?.status ?? "error"}.`);
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`RPC ${method} returned invalid JSON.`);
  }
  if (!payload || typeof payload !== "object" || payload.error) throw new Error(`RPC ${method} returned an error.`);
  if (!("result" in payload)) throw new Error(`RPC ${method} returned no result.`);
  return payload.result;
}

async function ethCall(rpcUrl, to, data, fetchImpl, blockTag = "latest") {
  return rpcCall(rpcUrl, "eth_call", [{ to, data }, blockTag], fetchImpl);
}

function parseBlock(result, expectedNumber) {
  if (!result || typeof result !== "object") throw new Error("eth_getBlockByNumber returned malformed block data.");
  const number = parseHexQuantity(result.number, "block.number");
  if (number !== expectedNumber) throw new Error("RPC block number does not match the snapshot block.");
  if (typeof result.hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(result.hash)) throw new Error("RPC block hash is malformed.");
  const timestamp = parseHexQuantity(result.timestamp, "block.timestamp");
  return { number, hash: result.hash, timestamp };
}

function addressFingerprint(address) {
  if (!address?.checksum) return "invalid";
  return `${address.checksum.slice(0, 8)}...${address.checksum.slice(-6)}`;
}

function looksLikeAddressPoisoning(sender, recipient) {
  if (!sender?.ok || !recipient?.ok || sender.lower === recipient.lower) return false;
  const a = sender.lower.slice(2);
  const b = recipient.lower.slice(2);
  return a.slice(0, 4) === b.slice(0, 4) && a.slice(-4) === b.slice(-4);
}

export function findNetwork(networkId) {
  return NETWORKS.find((network) => network.id === networkId) ?? NETWORKS[0];
}

export async function runSafeSendCheck(input = {}, fetchImpl = globalThis.fetch) {
  const network = findNetwork(input.networkId);
  const rpcInput = input.rpcUrl ? input.rpcUrl : network.rpc;
  const rpc = validateRpcUrl(rpcInput);
  const sender = inspectAddress(input.sender ?? "", "Sender");
  const recipient = inspectAddress(input.recipient ?? "", "Recipient");
  const recipientConfirm = inspectAddress(input.recipientConfirm ?? "", "Recipient confirmation");
  const tokenRaw = typeof input.token === "string" ? input.token.trim() : "";
  const token = tokenRaw ? inspectAddress(tokenRaw, "Token") : null;
  const checks = [];
  const live = { network: network.name, expectedChainId: network.chainId, rpcUrl: rpc.ok ? rpc.url : null, checkedAt: new Date().toISOString(), live: false };

  if (!recipient.ok) checks.push(check("recipient", "Recipient address", "fail", recipient.detail));
  else checks.push(check("recipient", "Recipient address", "pass", `Recipient checksum: ${recipient.checksum}; fingerprint: ${addressFingerprint(recipient)}`));

  if (recipientConfirm.empty) checks.push(check("recipient-confirm", "Recipient confirmation", "warn", "Recipient confirmation is empty. Paste the recipient again from the trusted source."));
  else if (!recipientConfirm.ok) checks.push(check("recipient-confirm", "Recipient confirmation", "fail", recipientConfirm.detail));
  else if (recipient.ok && recipientConfirm.lower !== recipient.lower) checks.push(check("recipient-confirm", "Recipient confirmation", "fail", "Recipient confirmation does not match the recipient address."));
  else checks.push(check("recipient-confirm", "Recipient confirmation", "pass", "Recipient confirmation matches the recipient address."));

  if (input.trustedSourceConfirmed === true) checks.push(check("trusted-source", "Trusted source", "pass", "User confirmed the full recipient address was compared with a trusted source."));
  else checks.push(check("trusted-source", "Trusted source", "warn", "Trusted-source comparison is not confirmed. SafeSend cannot prove address ownership by itself."));

  if (looksLikeAddressPoisoning(sender, recipient)) {
    checks.push(check("lookalike", "Lookalike address", "warn", "Sender and recipient share the same first and last characters but differ in the middle. Check for address poisoning."));
  }

  if (sender.empty) checks.push(check("sender", "Sender address", "warn", "Sender is empty, so balance cannot be checked."));
  else if (!sender.ok) checks.push(check("sender", "Sender address", "fail", sender.detail));
  else checks.push(check("sender", "Sender address", "pass", `Sender checksum: ${sender.checksum}`));

  if (token && !token.ok) checks.push(check("token-address", "Token address", "fail", token.detail));
  if (sender.ok && recipient.ok && sender.lower === recipient.lower) {
    checks.push(check("same-address", "Same address", "warn", "Sender and recipient are the same address."));
  }
  if (!rpc.ok) checks.push(check("rpc-url", "RPC URL", "fail", rpc.detail));

  let nativeAmount = null;
  try {
    nativeAmount = parseUnits(input.amount ?? "", 18);
    checks.push(check("amount-format", "Amount format", "pass", "Amount is a plain positive decimal."));
  } catch (error) {
    checks.push(check("amount-format", "Amount format", "fail", error.message));
  }

  if (!recipient.ok || !rpc.ok || !nativeAmount || (token && !token.ok) || (!sender.empty && !sender.ok)) {
    return { verdict: verdictFromChecks(checks), score: scoreFromChecks(checks), checks, live, network, sender, recipient, token, amount: input.amount ?? "" };
  }

  try {
    const chainId = parseHexQuantity(await rpcCall(rpc.url, "eth_chainId", [], fetchImpl), "eth_chainId");
    live.chainId = Number(chainId);
    live.live = true;
    if (chainId !== BigInt(network.chainId)) {
      checks.push(check("chain", "Network", "fail", `RPC chainId ${chainId.toString()} does not match ${network.name} (${network.chainId}).`));
    } else {
      checks.push(check("chain", "Network", "pass", `RPC chainId matches ${network.name} (${network.chainId}).`));
    }

    const blockNumber = parseHexQuantity(await rpcCall(rpc.url, "eth_blockNumber", [], fetchImpl), "eth_blockNumber");
    const blockTag = `0x${blockNumber.toString(16)}`;
    const block = parseBlock(await rpcCall(rpc.url, "eth_getBlockByNumber", [blockTag, false], fetchImpl), blockNumber);
    live.blockNumber = blockNumber.toString();
    live.blockHash = block.hash;
    live.blockTimestamp = block.timestamp.toString();
    const nowSeconds = BigInt(Math.floor(Date.now() / 1000));
    if (block.timestamp > nowSeconds + 300n) checks.push(check("block", "Latest block", "warn", `Snapshot block ${blockNumber.toString()} has a future timestamp.`));
    else if (block.timestamp < nowSeconds - 3600n) checks.push(check("block", "Latest block", "warn", `Snapshot block ${blockNumber.toString()} is older than one hour.`));
    else checks.push(check("block", "Latest block", "pass", `Snapshot block ${blockNumber.toString()} verified with hash ${block.hash.slice(0, 10)}...`));

    const recipientCode = parseHexData(await rpcCall(rpc.url, "eth_getCode", [recipient.checksum, blockTag], fetchImpl), "eth_getCode");
    const recipientIsContract = recipientCode !== "0x";
    live.recipientIsContract = recipientIsContract;
    checks.push(check("recipient-code", "Recipient type", recipientIsContract ? "warn" : "pass", recipientIsContract ? "Recipient has contract code. Confirm this contract or smart wallet is intended." : "Recipient has no contract code."));

    let senderNativeBalance = null;
    if (sender.ok) {
      senderNativeBalance = parseHexQuantity(await rpcCall(rpc.url, "eth_getBalance", [sender.checksum, blockTag], fetchImpl), "eth_getBalance");
      live.senderNativeBalance = formatUnits(senderNativeBalance, 18);
    }

    if (!token) {
      if (senderNativeBalance !== null) {
        if (senderNativeBalance < nativeAmount) {
          checks.push(check("native-balance", "Native balance", "fail", `Sender has ${formatUnits(senderNativeBalance, 18)} ${network.symbol}, below the amount.`));
        } else if (senderNativeBalance === nativeAmount) {
          checks.push(check("native-balance", "Native balance", "warn", "Sender balance equals the amount, leaving no native token for gas."));
        } else {
          checks.push(check("native-balance", "Native balance", "pass", `Sender native balance covers the amount: ${formatUnits(senderNativeBalance, 18)} ${network.symbol}.`));
        }
      }
    } else {
      const tokenCode = parseHexData(await rpcCall(rpc.url, "eth_getCode", [token.checksum, blockTag], fetchImpl), "token eth_getCode");
      if (tokenCode === "0x") {
        checks.push(check("token-code", "Token contract", "fail", "Token address has no contract code on this network."));
      } else {
        checks.push(check("token-code", "Token contract", "pass", "Token address has contract code."));
        const decimalsValue = decodeUint(await ethCall(rpc.url, token.checksum, SELECTORS.decimals, fetchImpl, blockTag), "decimals()");
        if (decimalsValue > 255n) throw new Error("Token decimals returned an unsafe value.");
        const decimals = Number(decimalsValue);
        live.tokenDecimals = decimals;
        let symbol = "";
        try {
          symbol = decodeSymbol(await ethCall(rpc.url, token.checksum, SELECTORS.symbol, fetchImpl, blockTag));
        } catch {
          symbol = "";
        }
        live.tokenSymbol = symbol || "TOKEN";
        checks.push(check("token-meta", "Token metadata", symbol ? "pass" : "warn", symbol ? `Token symbol: ${symbol}; decimals: ${decimals}.` : `Token symbol could not be read; decimals: ${decimals}.`));
        const tokenAmount = parseUnits(input.amount ?? "", decimals);
        live.tokenAmount = tokenAmount.toString();
        if (sender.ok) {
          const balanceData = `${SELECTORS.balanceOf}${sender.lower.slice(2).padStart(64, "0")}`;
          const tokenBalance = decodeUint(await ethCall(rpc.url, token.checksum, balanceData, fetchImpl, blockTag), "balanceOf()");
          live.senderTokenBalance = formatUnits(tokenBalance, decimals);
          if (tokenBalance < tokenAmount) {
            checks.push(check("token-balance", "Token balance", "fail", `Sender token balance is ${formatUnits(tokenBalance, decimals)} ${live.tokenSymbol}, below the amount.`));
          } else {
            checks.push(check("token-balance", "Token balance", "pass", `Sender token balance covers the amount: ${formatUnits(tokenBalance, decimals)} ${live.tokenSymbol}.`));
          }
          if (senderNativeBalance === 0n) checks.push(check("gas-balance", "Gas balance", "warn", "Sender has no native token for gas."));
        }
      }
    }
    const finalChainId = parseHexQuantity(await rpcCall(rpc.url, "eth_chainId", [], fetchImpl), "eth_chainId final");
    const finalBlockNumber = parseHexQuantity(await rpcCall(rpc.url, "eth_blockNumber", [], fetchImpl), "eth_blockNumber final");
    if (finalChainId !== chainId || finalBlockNumber < blockNumber) {
      checks.push(check("rpc-consistency", "RPC consistency", "fail", "RPC chain or block moved backwards during the check."));
    } else {
      checks.push(check("rpc-consistency", "RPC consistency", "pass", "RPC chain stayed stable and block height did not move backwards during the check."));
    }

    if (!input.rpcUrl && network.rpcs.length > 1) {
      const secondary = validateRpcUrl(network.rpcs[1]);
      if (!secondary.ok) {
        checks.push(check("rpc-quorum", "RPC quorum", "warn", "Secondary RPC URL is invalid, so quorum was not checked."));
      } else {
        try {
          const secondaryChainId = parseHexQuantity(await rpcCall(secondary.url, "eth_chainId", [], fetchImpl), "secondary eth_chainId");
          const secondaryCode = parseHexData(await rpcCall(secondary.url, "eth_getCode", [recipient.checksum, "latest"], fetchImpl), "secondary eth_getCode");
          const secondaryIsContract = secondaryCode !== "0x";
          if (secondaryChainId !== chainId || secondaryIsContract !== recipientIsContract) {
            checks.push(check("rpc-quorum", "RPC quorum", "fail", "Secondary RPC disagrees on chain ID or recipient contract status."));
          } else {
            checks.push(check("rpc-quorum", "RPC quorum", "pass", "Secondary RPC agrees on chain ID and recipient contract status."));
          }
        } catch {
          checks.push(check("rpc-quorum", "RPC quorum", "warn", "Secondary RPC could not be checked."));
        }
      }
    } else if (!input.rpcUrl) {
      checks.push(check("rpc-quorum", "RPC quorum", "warn", "Only one public RPC is configured for this network; snapshot consistency was checked, but independent quorum was not available."));
    }
  } catch (error) {
    checks.push(check("live-rpc", "Live RPC", "fail", error.message));
  }

  return { verdict: verdictFromChecks(checks), score: scoreFromChecks(checks), checks, live, network, sender, recipient, token, amount: input.amount ?? "" };
}

export function summarizeResult(result) {
  const lines = [
    `SafeSend verdict: ${result.verdict}`,
    `Score: ${result.score}/100`,
    `Network: ${result.network.name}`,
    `Recipient: ${result.recipient.checksum ?? "invalid"}`,
    `Amount: ${result.amount}`,
    `Live RPC: ${result.live.live ? "yes" : "no"}`,
    `Checked at: ${result.live.checkedAt}`,
    "",
    ...result.checks.map((item) => `- ${item.status.toUpperCase()}: ${item.label} - ${item.detail}`)
  ];
  return lines.join("\n");
}
