# SafeSend Security

SafeSend is a local, read-only checker.

## Security properties

- No wallet connection.
- No transaction signing or sending.
- No private key, seed phrase, password, or API key input.
- No backend and no database.
- No third-party JavaScript dependencies.
- RPC calls are read-only JSON-RPC methods only.
- Custom RPC URLs must use HTTPS, except local development hosts.
- RPC URLs containing credentials are rejected.
- RPC responses are validated for JSON shape, error fields, hex format, block hash/timestamp sanity, and maximum result size.
- Balance, code, and token reads use one snapshot block tag.
- Secondary RPC quorum is checked where a second public RPC is configured.
- User input and RPC-derived text are rendered with `textContent`.
- The page sets a restrictive Content Security Policy.
- Failed network verification is fail-closed: the verdict becomes `STOP`.

## Reviewed risks

- Broken access control: not applicable; there is no account system or privileged action.
- Injection: no SQL, shell, HTML injection, or dynamic code execution paths.
- Exposed secrets: no secret inputs or storage.
- Unsafe dependencies: none.
- Business logic errors: covered by tests for wrong chain, contract recipient, insufficient token balance, malformed RPC, invalid address, and amount parsing.
- Precision errors: amount parsing uses `BigInt` base units and rejects excess decimal places.
- Smart contract risk: SafeSend has no smart contract and never calls state-changing methods.

## Residual risk

A compromised or misleading RPC endpoint can still return false chain data if every configured source is wrong or colluding. SafeSend reduces this risk with chain ID checks, snapshot-block consistency, block hash/timestamp sanity, repeat chain/block checks, and secondary RPC quorum where available. Address ownership cannot be proven without a recipient signature; SafeSend therefore requires recipient confirmation and a trusted-source comparison before a clean result. Users should still compare the recipient address with a trusted source and can use a custom RPC they trust.
