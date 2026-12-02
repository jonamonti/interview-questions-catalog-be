---
slug: what-is-authorization
language: en
title: What is authorization?
label: Authorization
difficulty: easy
tags: [security, authorization]
verified: 2026-12-02
---

Authorization decides whether an entity (a logged-in user, a service, or even an anonymous visitor) is allowed to perform a specific action on a specific resource. It is separate from authentication, which only checks who someone is: being logged in does not mean you can do everything the system supports.

## Authentication versus authorization

|                 | Authentication                                     | Authorization                                                            |
| --------------- | -------------------------------------------------- | ------------------------------------------------------------------------ |
| Question        | who are you?                                       | what are you allowed to do?                                              |
| Happens         | first                                              | after authentication, on every request                                   |
| Failure in HTTP | `401 Unauthorized`: credentials missing or invalid | `403 Forbidden`: credentials are valid, but not enough for this resource |
| Example         | logging in with a password                         | an editor can edit articles, but cannot delete users                     |

Some servers answer `404` instead of `403` to hide that a resource exists at all from people who may not see it.

## Principles that matter

These are the points that OWASP stresses for access control:

- **Least privilege:** give each user only the access their job needs, and review it from time to time, because permissions tend to grow.
- **Deny by default:** if no rule explicitly allows a request, refuse it.
- **Check on every request:** enforce permissions consistently on all endpoints, including AJAX and internal calls. One missed check exposes the resource, so centralise the enforcement.
- **Enforce on the server:** hiding a button in the interface is good for the experience, but a client can be bypassed, so it is never the real check.
- **Check the object, not only the role:** to prevent insecure direct object references (IDOR), verify that the current user may access this specific record. Hard-to-guess IDs are not a protection.
- **Fail safely:** a failed check should produce a consistent error that does not leak details and does not leave a path to bypass.
- **Log and test:** record access decisions and failures, and write tests for the access rules, including the "deny" cases.

## Common models

- **RBAC (role-based access control):** permissions are given to roles (`admin`, `editor`, `viewer`) and users get roles. It is simple at first, but it becomes unwieldy as roles multiply, and it is weak at "can this user edit this particular document?".
- **ABAC (attribute-based access control):** decisions use attributes of the user, the resource and the context (department, ownership, time of day, device). Finer-grained, but more complex to manage.
- **ReBAC (relationship-based access control):** decisions follow relationships between users and objects, such as "owner of" or "member of the team that owns".

## An example in code

```ts
// Authentication: who is this? (done earlier, e.g. by a middleware)
const user = request.user;

// Authorization: may this user do this to this document?
const document = await documents.find(request.params.id);
if (!document) return response.status(404).end();
if (document.ownerId !== user.id && !user.roles.includes("admin")) {
  return response.status(403).end(); // authenticated, but not allowed
}
```

## In this project

The API has one kind of authorization: write requests (`POST`, `PATCH`, `DELETE`) need the `x-api-key` header, and reads are public. A request without a valid key gets a `401`, in the standard error format.

## References

- [Authorization Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [HTTP authentication, 401 and 403 (MDN Web Docs)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication)
