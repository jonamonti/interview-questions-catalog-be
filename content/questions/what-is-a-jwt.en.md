---
slug: what-is-a-jwt
language: en
title: What is a JWT?
label: JWT
difficulty: medium
tags: [security, jwt, authentication]
verified: 2026-12-02
---

A JWT (JSON Web Token, pronounced "jot") is a compact, URL-safe string that carries claims (statements such as "this is user 42, who is an admin") as a JSON object, and protects them with a signature (or with encryption). It is defined in RFC 7519 and is mostly used to prove who a user is and what they may access, without the server having to keep a session for them.

## Structure

A JWT has three parts separated by dots, each encoded in Base64URL:

```
header.payload.signature
```

- **Header:** says which type of token it is and which algorithm signed it, for example `{"alg": "HS256", "typ": "JWT"}`.
- **Payload:** the claims. RFC 7519 defines seven optional standard ones: `iss` (who issued the token), `sub` (the subject, usually the user ID), `aud` (the intended audience), `exp` (the time after which it must be rejected), `nbf` (not valid before), `iat` (when it was issued) and `jti` (a unique ID). You can add your own claims.
- **Signature:** created by signing the encoded header and payload with a secret key (or a private key for asymmetric algorithms). It lets the receiver detect that the token was changed.

```js
const crypto = require("node:crypto");

const encode = (object) =>
  Buffer.from(JSON.stringify(object)).toString("base64url");

const header = encode({ alg: "HS256", typ: "JWT" });
const payload = encode({
  sub: "42",
  name: "Ada",
  admin: false,
  exp: 1700003600,
});
const signature = crypto
  .createHmac("sha256", "a-secret-key")
  .update(`${header}.${payload}`)
  .digest("base64url");

const token = `${header}.${payload}.${signature}`;

// Anyone can read the payload: it is encoded, not encrypted
console.log(JSON.parse(Buffer.from(payload, "base64url").toString()));
// { sub: '42', name: 'Ada', admin: false, exp: 1700003600 }

// But nobody can change it without the secret: the signature stops matching
const check = (t) => {
  const [h, p, s] = t.split(".");
  const expected = crypto
    .createHmac("sha256", "a-secret-key")
    .update(`${h}.${p}`)
    .digest("base64url");
  return expected === s;
};
console.log(check(token)); // true
const forged = `${header}.${encode({ sub: "42", admin: true })}.${signature}`;
console.log(check(forged)); // false
```

In real projects use a well-maintained library to sign and verify, and do not write your own.

## How it is used

After the user logs in, the server returns a JWT. The client sends it on every request in the `Authorization` header:

```
Authorization: Bearer <token>
```

The server verifies the signature and the claims (`exp`, `iss`, `aud`) and, if they are valid, trusts what is in the payload. Because the token carries the information, the server can often skip a database or session lookup (stateless authentication).

## Signed versus encrypted

A JWT is usually a **JWS** (JSON Web Signature): the content is signed, so you can verify it was not tampered with, but it is **readable by anyone** who has the token. A **JWE** (JSON Web Encryption) encrypts the content to keep it confidential. Most "JWTs" you meet are signed only.

## Security points

- **Do not put secrets in the payload.** Signing protects against tampering, not against reading.
- **Verify the algorithm.** The header says how the token was signed, and an attacker controls it. Let your library accept only the algorithms you expect: a token with `alg: none` is unsigned and must be rejected, and an RSA-signed token must not be accepted as if it were an HMAC one (algorithm confusion).
- **Use strong keys.** An HMAC secret needs high entropy; a human-memorable password is not good enough.
- **Validate the claims,** not only the signature: check the expiry (`exp`), the issuer (`iss`) and the audience (`aud`), and do not trust any content before the signature is verified.
- **Keep tokens short-lived.** A stolen token works until it expires, which limits the damage.
- **Revocation is hard.** Being stateless is the strength and the weakness: the server cannot easily "log out" a token before it expires, unless it keeps a deny list, which brings back state. A common compromise is a short-lived access token plus a longer-lived refresh token.
- **Handle storage carefully.** Tokens are credentials. Storing sensitive session data in browser storage is discouraged, because any script on the page can read it.
- **Size:** everything is sent with each request, so keep the payload small.

## References

- [RFC 7519: JSON Web Token (JWT)](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 8725: JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725)
- [Introduction to JSON Web Tokens (jwt.io)](https://www.jwt.io/introduction)
- [HTTP authentication, Bearer scheme (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication)
