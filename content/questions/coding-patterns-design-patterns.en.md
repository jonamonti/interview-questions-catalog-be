---
slug: coding-patterns-design-patterns
language: en
title: What do you know about coding patterns (design patterns)?
label: Design patterns
difficulty: medium
tags: [software-design, design-pattern, oop]
verified: 2026-12-02
---

A coding pattern, usually called a **design pattern**, is a typical, general solution to a problem that keeps appearing in software design: a blueprint you adapt to your own program, not a piece of code you copy in.

It is also not an algorithm. An algorithm is a precise list of steps, while a pattern describes the shape of a solution and leaves the details to you. Knowing them gives you a shared vocabulary ("use a factory here", "that is an observer") and proven ways to handle recurring design problems.

## How patterns are described

A catalogue entry normally states the **intent** (the problem and the solution in short), the **motivation** (why the problem matters), the **structure** (the classes or objects involved and how they relate) and an example. The classic catalogue is the "Gang of Four" book (_Design Patterns_, 1994), which sorts patterns into three groups.

## The three groups

**Creational patterns: how objects are created**

| Pattern                           | Idea                                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------------- |
| Factory Method / Abstract Factory | let a method or a family of methods decide which object to create, without naming concrete classes |
| Builder                           | assemble a complex object step by step                                                             |
| Prototype                         | create new objects by copying an existing one                                                      |
| Singleton                         | guarantee that a class has one instance, with global access to it                                  |

**Structural patterns: how objects are composed**

| Pattern           | Idea                                                                               |
| ----------------- | ---------------------------------------------------------------------------------- |
| Adapter           | make incompatible interfaces work together                                         |
| Decorator         | add behavior to an object by wrapping it                                           |
| Facade            | offer a simple interface to a complex subsystem                                    |
| Proxy             | stand in for another object and control access to it                               |
| Composite         | treat one object and a group of objects the same way (trees)                       |
| Bridge, Flyweight | separate an abstraction from its implementation; share common state to save memory |

**Behavioral patterns: how objects communicate**

| Pattern                                     | Idea                                                                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Observer                                    | notify subscribers automatically when something changes                                                                |
| Strategy                                    | make algorithms interchangeable                                                                                        |
| Command                                     | turn a request into an object                                                                                          |
| Iterator                                    | walk through a collection without exposing its structure                                                               |
| State                                       | change an object's behavior when its internal state changes                                                            |
| Chain of Responsibility                     | pass a request along handlers until one handles it                                                                     |
| Mediator, Memento, Template Method, Visitor | centralise communication; save and restore state; fix an algorithm's skeleton; add operations without changing classes |

## Examples in JavaScript

**Factory:** a function that decides which object to build.

```js
const createNotifier = (type) => {
  const senders = {
    email: (message) => `email: ${message}`,
    sms: (message) => `sms: ${message}`,
  };
  if (!senders[type]) throw new Error(`Unknown type ${type}`);
  return { send: senders[type] };
};

createNotifier("sms").send("hi"); // "sms: hi"
```

**Observer:** Node's `EventEmitter` is the pattern built in.

```js
const EventEmitter = require("node:events");
const orders = new EventEmitter();

orders.on("created", (order) => console.log("email for order", order.id));
orders.on("created", (order) => console.log("stock updated for", order.id));
orders.emit("created", { id: 7 }); // both listeners react
```

**Strategy:** swap the algorithm without changing the code that uses it.

```js
const sortBy = {
  price: (a, b) => a.price - b.price,
  name: (a, b) => a.name.localeCompare(b.name),
};
items.sort(sortBy.price); // or sortBy.name
```

**Decorator:** wrap a function to add behavior.

```js
const withLogging =
  (fn) =>
  (...args) => {
    const result = fn(...args);
    console.log(`${fn.name}(${args}) ->`, result);
    return result;
  };
withLogging(add)(2, 3); // add(2,3) -> 5
```

**Adapter:** make an old interface look like the one your code expects.

```js
const adapter = { name: () => oldApi.getUserName().toUpperCase() };
```

**Singleton:** in Node, a module is loaded once and cached, so exporting one object from a module gives every importer the same instance. That is how this project shares a single database client.

## Things to keep in mind

- **A pattern is a tool, not a goal.** Using one where there is no problem to solve only adds complexity.
- **Some patterns are partly built into the language.** In JavaScript, closures and first-class functions make Strategy, Command and Decorator lighter than in class-based languages, and `EventEmitter` is Observer.
- **Singletons have a cost:** global state is hard to test and hides dependencies, so many teams avoid them or pass dependencies in explicitly.
- **Name the pattern, but explain the problem it solves.** In an interview, "I used a strategy so the sorting rule can change without touching the list code" is a better answer than the name alone.

## References

- [What is a design pattern? (Refactoring.Guru)](https://refactoring.guru/design-patterns/what-is-pattern)
- [Design patterns catalog (Refactoring.Guru)](https://refactoring.guru/design-patterns/catalog)
- [Enterprise application architecture patterns catalog (Martin Fowler)](https://martinfowler.com/eaaCatalog/)
