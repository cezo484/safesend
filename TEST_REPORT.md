# SafeSend Test Report

Date: 2026-12-06

## Commands run

```bash
npm run check
```

Result: passed.

Output:

```text
SafeSend tests passed: keccak, checksum, confirmation gates, amount parsing, RPC URL policy, snapshot/quorum warnings, ready/wrong-chain/contract/token/malformed flows.
```

## Coverage

- Keccak-256 empty-string vector.
- EIP-55 checksum conversion.
- Amount parsing with `BigInt` base units.
- Rejection of exponent amounts and excess decimal places.
- RPC URL policy: plain HTTP public URLs rejected; credential URLs rejected.
- Recipient confirmation and trusted-source gates.
- Snapshot block verification and single-RPC quorum warning for Robinhood Chain.
- Ready native-transfer flow with fake RPC.
- Wrong-chain flow returns `STOP`.
- Contract recipient flow returns `CAUTION`.
- ERC-20 insufficient-balance flow returns `STOP`.
- Malformed RPC flow returns `STOP`.
- Invalid recipient flow returns `STOP`.

## Live RPC check

Robinhood Chain RPC was checked live on 2026-12-06. It returned chain ID `4663` and a current block number. With the public example sender, SafeSend returned `STOP` because that sender had zero native balance. That is the expected fail-closed behavior.

## Static security scan

Searched project code for `innerHTML`, `outerHTML`, `eval`, `new Function`, `document.write`, browser storage, transaction-sending methods, signing methods, and secret-handling terms. Matches were limited to user-facing safety text and a smart-wallet warning string. No unsafe code path was found.
