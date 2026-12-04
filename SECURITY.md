# Security policy

This is a personal project: a public, read-only catalog of interview questions
(the API in this repository and the site in
[interview-questions-catalog-fe](https://github.com/jonamonti/interview-questions-catalog-fe)).
There is no login, no user accounts and no stored visitor data. Even so, if you
find a security problem, I would like to hear about it.

## How to report

**Use GitHub's private reporting:** open the
[Security tab](https://github.com/jonamonti/interview-questions-catalog-be/security/advisories/new)
of this repository and choose **Report a vulnerability**. Only I can see the
report, and we can talk there.

Please do not open a public issue or a pull request for a security problem
before it is fixed.

A good report says:

- what the problem is and where (a URL, an endpoint, a file);
- how to reproduce it (the request, the input, the steps);
- what you think an attacker could do with it.

## What to expect

I read every report and answer on a best-effort basis, usually within a week. I
will tell you whether I can reproduce it, and when it is fixed. If you want to be
credited when the fix is published, say so in the report.

There is no bug bounty.

## What is in scope

- The API (`https://api.questions-i-got-asked.dev`, also reachable at
  `https://interview-questions-catalog-be.onrender.com`) and its code in
  this repository: injection, broken access control on the write endpoints, a
  leak of the API key or of data that should not be public, a missing or wrong
  security header, and similar.
- The site and its code in the frontend repository.

## What is out of scope

- Denial-of-service and load tests (the API has rate limits; please do not try to
  overload it, and it runs on a free host that sleeps when idle).
- Social engineering, physical attacks, and attacks on the services I use
  (GitHub, Render, Neon, Cloudflare): report those to the provider.
- Findings that need an already compromised browser or computer.
- The public API documentation (`/api/docs`) being public: that is on purpose,
  see [docs/production-security.md](docs/production-security.md).

## Supported versions

Only the current `main` branch, which is what runs in production.

## How the project is secured

The settings and how to verify them are in
[docs/production-security.md](docs/production-security.md).
