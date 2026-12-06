# SafeSend Demo Script

## 30-second pitch

SafeSend checks a crypto transfer before it is sent. It validates the address checksum, confirms the live network chain ID, checks whether the recipient is a contract, and compares the amount with native or ERC-20 balance. It never connects a wallet or sends a transaction.

## Demo flow

1. Open SafeSend.
2. Select Robinhood Chain.
3. Click **Fill example**.
4. Run the check.
5. Show the verdict, score, live block, and check list.
6. Change one character in the recipient address and run again to show checksum failure.
7. Add an ERC-20 token address and show token decimals, symbol, and balance checks.
8. Copy the summary.

## Backup plan

If the public RPC is unavailable, SafeSend returns `STOP` with a live-RPC failure check. That fail-closed result is part of the demo: SafeSend does not guess when network verification fails.
