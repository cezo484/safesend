# SafeSend

SafeSend is a read-only pre-send checker for EVM transfers. It checks recipient and sender address format, EIP-55 checksum, selected network chain ID, latest block, recipient contract code, native balance, and ERC-20 metadata/balance before a user sends anything.

It does not connect a wallet, request a signature, store keys, or send transactions.

## Run locally

```bash
npm run check
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## What it checks

- Recipient address format, zero-address rejection, and EIP-55 checksum.
- Recipient confirmation field and trusted-source comparison gate.
- Address-poisoning lookalike warning when sender and recipient share first/last characters but differ in the middle.
- Sender address format and checksum when provided.
- Amount as a plain positive decimal, with decimal-place limits.
- RPC URL policy: HTTPS only, except local development hosts; URLs with credentials are rejected.
- Live `eth_chainId` match against the selected network.
- Snapshot block verification with `eth_getBlockByNumber`, block hash, timestamp sanity, and repeat chain/block consistency checks.
- Secondary RPC quorum where a second public RPC is configured.
- Latest block through `eth_blockNumber`.
- Recipient contract code through `eth_getCode`.
- Native balance through `eth_getBalance`.
- ERC-20 contract code, `decimals()`, `symbol()`, and `balanceOf(sender)` through read-only `eth_call`.

## Verdicts

- `READY`: no failed or warning checks.
- `CAUTION`: no failed checks, but at least one warning needs review.
- `STOP`: at least one failed check. Do not send until the failed item is fixed.

## Assets

- Logo: `assets/logo.png`
- Cover: `assets/cover.png`

## Limitations

SafeSend cannot prove that an address belongs to the intended person without a recipient signature. It reduces that risk with a recipient-confirmation field, a trusted-source comparison gate, checksum validation, address fingerprints, and lookalike warnings. RPC risk is reduced with snapshot-block reads, block hash/timestamp checks, repeat chain/block consistency checks, and secondary RPC quorum where available. Always compare the full recipient address with a trusted source before sending.
