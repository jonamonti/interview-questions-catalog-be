---
slug: what-is-authentication
language: en
title: What is authentication?
label: Authentication
difficulty: easy
tags: [security, authentication]
verified: 2026-12-02
---

Authentication is the process of confirming that a person, a service or a website is who or what it claims to be. The system checks one or more **authenticators** (something you know, like a password; something you have, like a security token or phone; something you are, like a fingerprint) and, if they check out, it knows who is making the request.

It answers "who are you?". The question "what are you allowed to do?" is **authorization**, which is a separate step that happens after authentication.

## The usual flow on the web

1. The client sends credentials (for example an email and a password) over HTTPS.
2. The server verifies them. For passwords it compares against a stored hash, never against the password itself.
3. If they are valid, the server gives the client something to prove its identity on later requests: a **session** (a random session ID, usually in a cookie, that the server looks up) or a **token** such as a JWT.
4. The client sends that proof with every request, and the server checks it before it handles the request.

HTTP has a built-in framework for this: when credentials are missing or invalid the server answers **401 Unauthorized** with a `WWW-Authenticate` header that says how to authenticate, and the client retries with an `Authorization` header (`Authorization: Basic ...` or `Authorization: Bearer <token>`). Basic sends the user and password only base64-encoded, which is not encryption, so it must only be used over HTTPS.

## Factors and multi-factor authentication

| Factor             | Example                                   |
| ------------------ | ----------------------------------------- |
| something you know | password, PIN                             |
| something you have | authenticator app, hardware key, SMS code |
| something you are  | fingerprint, face                         |

**Multi-factor authentication (MFA)** requires two or more different factors. OWASP presents it as the strongest defense against most password attacks, including brute force.

## Good practices (OWASP)

- **Passwords:** allow long passphrases (at least 64 characters) and all characters, block common and breached passwords, and do not force periodic changes without a reason. Store them with proper cryptographic hashing and compare them in constant time.
- **Generic errors:** login, password recovery and registration should answer the same way whether or not the account exists, so attackers cannot find out which accounts are real. Response times and status codes can leak the same information.
- **Protect against automated attacks:** throttle login attempts and use lockouts or exponential backoff tied to the account, not just the source address. CAPTCHA helps, but it is not a complete defense.
- **Sessions:** use unpredictable session IDs, and rotate or invalidate them after re-authentication.
- **TLS:** serve the login page and everything after it over HTTPS only.
- **Logging:** record failed logins and lockouts, and review them.

## Related standards

Do not invent your own login system if you can avoid it. **OpenID Connect** is an identity layer on top of OAuth 2.0 for authentication and single sign-on ("Sign in with Google"), and **OAuth 2.0** is a framework for authorizing delegated access to APIs.

## References

- [Authentication Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [HTTP authentication (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication)
