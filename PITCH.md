# SafeSend Pitch

## Problem

Crypto sends fail in ordinary ways: wrong network, copied address typo, address poisoning, insufficient balance, wrong token contract, or sending to a contract that was not intended. Once sent, most transfers cannot be reversed.

## Solution

SafeSend is a read-only pre-send checker. Before a user signs anything, it validates the recipient checksum, requires recipient confirmation and trusted-source comparison, verifies the live chain ID, reads a snapshot block, checks recipient contract code, and compares native or ERC-20 balance with the amount.

## Why it is strong

- No wallet connection, no signature, no transaction.
- Fail-closed verdicts: failed network verification becomes `STOP`.
- Snapshot-block reads reduce inconsistent RPC answers.
- Secondary RPC quorum is used where a second public RPC is configured.
- Address-poisoning lookalikes are flagged.
- Amount parsing uses `BigInt` base units, avoiding floating-point rounding.

## Demo

Open the site, fill the example, run the check, then change one recipient character to show checksum failure. Add an ERC-20 token to show decimals, symbol, and balance checks.

## Remaining submission needs

Developer wallet, public demo link, GitHub repository, demo video, and Mehmet's final submission approval.
