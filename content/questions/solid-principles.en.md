---
slug: solid-principles
language: en
title: What are the SOLID principles?
label: SOLID
difficulty: medium
tags: [software-design, solid, oop]
verified: 2026-12-02
---

SOLID is an acronym for five principles of object-oriented design that help you write code that is easier to understand, change and test: Single responsibility, Open-closed, Liskov substitution, Interface segregation and Dependency inversion.

Robert C. Martin introduced the basic principles in his 2000 paper _Design Principles and Design Patterns_, and Michael Feathers coined the acronym around 2004.

## S: Single responsibility

A class (or module) should have **one reason to change**: it should do one job. Code that does several jobs changes for several reasons, so a change for one reason can break the others.

```js
// Mixed: it formats, saves and emails (three reasons to change)
class Report {
  generate() {}
  saveToDisk() {}
  sendByEmail() {}
}

// Separated: each class changes for one reason only
class ReportGenerator {
  generate() {}
}
class ReportStorage {
  save(report) {}
}
class ReportMailer {
  send(report) {}
}
```

## O: Open-closed

Software should be **open for extension but closed for modification**: you add new behavior with new code, without editing code that already works and is tested, which lowers the risk of introducing bugs.

```js
const rules = [(total) => (total > 100 ? total * 0.9 : total)];
const price = (total) => rules.reduce((current, rule) => rule(current), total);

rules.push((total) => total - 5); // a new discount, and `price` did not change
price(200); // 175
```

## L: Liskov substitution

Code written for a base type must keep working when you give it **any subtype**. A subclass must honor the contract of its parent, so swapping it in does not break the program. This is what makes polymorphism reliable.

```js
class Bird {
  fly() {
    return "flies";
  }
}
class Penguin extends Bird {
  fly() {
    throw new Error("cannot fly"); // breaks code that expects every Bird to fly
  }
}
```

The fix is in the design: do not put `fly()` on a type that not every bird satisfies (for example, have a separate `FlyingBird`), instead of overriding it with something that fails.

## I: Interface segregation

A client should not be forced to depend on methods it does not use. Prefer several small, focused interfaces to one large one, which reduces coupling.

```js
// Too big: a read-only report page must also know about writing
// interface Repository { find(); save(); delete(); }

// Segregated
// interface Reader { find() }
// interface Writer { save(); delete() }
```

JavaScript has no `interface` keyword, so in practice this means: a function should ask only for the methods it needs (a `reader` with `find`), not for a huge object.

## D: Dependency inversion

High-level code should depend on **abstractions**, not on concrete implementations. Then you can change an implementation, or replace it with a fake in tests, without touching the code that uses it. It is usually done by passing the dependency in (dependency injection).

```js
class OrderService {
  constructor(repository) {
    this.repository = repository; // any object with `save`
  }
  place(order) {
    return this.repository.save(order);
  }
}

new OrderService({ save: (order) => `saved ${order.id} in memory` }).place({
  id: 1,
});
```

The same service works with a Postgres repository in production and an in-memory one in a test.

## Using them well

- They are **guidelines, not laws**. Applied mechanically they produce many tiny classes and indirection that nobody needs. Use them when you feel the pain they address: a class that changes for unrelated reasons, a long `if/else` that grows with every new case, a subtype that breaks callers, or code that cannot be tested without a database.
- They fit together: single responsibility keeps pieces small, dependency inversion lets you replace them, and open-closed and Liskov make the replacement safe.
- In interviews, give the one-line rule and a small example for each.

## References

- [SOLID (Wikipedia)](https://en.wikipedia.org/wiki/SOLID)
