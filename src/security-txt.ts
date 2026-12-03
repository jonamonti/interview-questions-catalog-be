// Served at /.well-known/security.txt (RFC 9116): where to report a security
// problem. `Expires` must be renewed before it passes (a test warns 30 days
// before). The same policy is in SECURITY.md.
export const SECURITY_TXT_EXPIRES = "2027-12-03T00:00:00.000Z";

export const SECURITY_TXT = `Contact: https://github.com/jonamonti/interview-questions-catalog-be/security/advisories/new
Expires: ${SECURITY_TXT_EXPIRES}
Preferred-Languages: en, es, pt
Policy: https://github.com/jonamonti/interview-questions-catalog-be/blob/main/SECURITY.md
`;
