# SafeSend Architecture

## Components

- `index.html`: static page shell and form.
- `styles.css`: responsive black-and-white interface matching the approved logo and cover.
- `app.js`: browser wiring. It renders all user and RPC text with `textContent`, not HTML injection.
- `src/safesend.js`: pure checker core plus read-only JSON-RPC calls.
- `tests/test.js`: Node tests with fake RPC responses.

## Data flow

1. The user enters network, optional sender, recipient, optional ERC-20 token, and amount.
2. Local checks validate address format, EIP-55 checksum, amount format, and RPC URL policy.
3. If local checks pass, SafeSend calls read-only RPC methods: `eth_chainId`, `eth_blockNumber`, `eth_getCode`, `eth_getBalance`, and ERC-20 `eth_call` reads.
4. The core returns checks, score, verdict, live metadata, and a copyable summary.
5. The browser renders the result and an explorer link built only from the selected network preset and checksum address.

## Threat model

- Wrong-network sends: mitigated by live chain ID comparison, snapshot-block reads, repeat chain/block consistency checks, and secondary RPC quorum where configured.
- Address typos and poisoning: mitigated by format, zero-address, EIP-55 checksum, recipient-confirmation, trusted-source gate, fingerprint display, and lookalike warnings.
- Amount mistakes: mitigated by plain-decimal parsing, decimal-place limits, and balance comparison.
- Token mistakes: mitigated by contract-code, decimals, symbol, and balance reads.
- Malicious or broken RPC data: mitigated by JSON-RPC shape checks, hex validation, result-size caps, and fail-closed verdicts.
- XSS through addresses, token symbols, or RPC text: mitigated by DOM `textContent` rendering and symbol sanitization.
- Credential leakage: mitigated by rejecting RPC URLs with credentials and never requesting keys, passwords, seed phrases, or signatures.

## Non-goals

SafeSend does not identify the owner of an address, predict token price, estimate final gas cost in dollars, or submit transactions.
