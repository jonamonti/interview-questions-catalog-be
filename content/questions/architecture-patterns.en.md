---
slug: architecture-patterns
language: en
title: What do you know about architecture patterns?
label: Architecture
difficulty: medium
tags: [software-design, architecture, system-design]
verified: 2026-12-02
---

An architecture pattern (or architecture style) is a family of architectures that share specific characteristics: it sets the main parts of a system, how they depend on and talk to each other, and the rules they all follow.

Where a design pattern solves a problem inside a piece of code, an architecture pattern shapes the whole application or the whole system. No style is the best one: each is a set of constraints with benefits and costs, and the choice depends on the problem.

## Styles as constraints

An architecture style restricts the design: which kinds of elements are allowed and how they may relate. Those constraints are what give the system its qualities. Microservices, for example, require that each service has a single responsibility, is independent of the others, and owns its data privately, and in return you can deploy services independently and isolate faults. Be practical: understand why you choose a style before how to implement it, and sometimes relax a constraint instead of chasing purity.

## The ones to know

**Monolith:** the application is one deployable unit. Simple to build, test and deploy while it is small. The costs: any change means redeploying everything, the boundaries between modules tend to erode over time, and you can only scale the whole thing.

**Layered (N-tier):** the application is divided into layers, each with one responsibility, where a layer only calls the layers below it. Typical layers are presentation, business logic and data access. It is traditional, easy to understand, and a good fit when the domain is not changing quickly. The downside is that horizontal layering makes it hard to change one feature without touching several layers.

```
HTTP request -> routes -> validation -> controller -> service -> repository -> database
```

**MVC (Model-View-Controller):** separates the business logic and data (the model) from how it is displayed (the view) and from the handling of input (the controller). The user's input goes to the controller, the controller changes the model, the model notifies the view, and the view shows the result. It is the classic pattern for user interfaces and web frameworks.

**Hexagonal (ports and adapters):** keeps the core business logic apart from anything external. The core defines **ports** (interfaces for talking to the outside), and **adapters** translate between a port and a real technology: an HTTP interface, a test harness, a SQL database, an in-memory fake. The core depends only on the ports, so you can test it without a database or a UI, and swap technologies without touching the logic.

```js
// The core only knows the port "rateFor"
const createDiscountService = (rates) => ({
  priceWithDiscount: (customerId, price) =>
    price * (1 - rates.rateFor(customerId)),
});

// An adapter for tests: no database needed
const inMemoryRates = { rateFor: (id) => (id === "vip" ? 0.2 : 0) };
createDiscountService(inMemoryRates).priceWithDiscount("vip", 100); // 80
```

**Microservices:** the application is a set of small, autonomous services, each built around a business capability, running in its own process, with its own data store, talking to the others through lightweight APIs (often HTTP). They can be developed, deployed and scaled independently, and teams can own a service. The cost is that it is a distributed system: calls over the network are slower and less reliable than in-process calls, data consistency becomes eventual, and you need service discovery, monitoring and mature DevOps practices.

**Event-driven:** producers publish events and consumers react to them, usually through a broker, with producers and consumers decoupled from each other. It fits real-time processing, IoT and systems that must scale. The challenges are guaranteed delivery, event ordering, duplicate messages and eventual consistency.

**Web-queue-worker:** a web front end handles requests, a message queue carries long jobs, and a back-end worker processes them, so the web part stays fast. It is easy to understand and a good fit for a simple domain with some heavy processing, but both parts can grow into monoliths without care.

**Others you may hear about:** CQRS (separate models for reading and writing), big data pipelines, and big compute (many cores working on parallel tasks).

## How to choose

- Start from the problem and the non-functional requirements: what matters most (time to market, scalability, reliability, cost, team size)?
- **Match the complexity to the domain.** A style that is too simple for the problem leads to a "big ball of mud" where dependencies are not managed, and one that is too complex adds cost with no benefit.
- Consider the team: microservices need strong operational practices.
- A well-structured monolith (clear modules, clear layers) is a good starting point and can be split later if you need to. Changing the architecture later is costly, so it is worth thinking before you start.

## In this project

The API is a layered monolith: each module (`question`, `tag`, `health`) has routes, validation, controllers, services and repositories, and the frontend is a separate single-page app that talks to it through the HTTP API.

## References

- [Architecture styles (Azure Architecture Center, Microsoft Learn)](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/)
- [Microservices (Martin Fowler and James Lewis)](https://martinfowler.com/articles/microservices.html)
- [Hexagonal architecture (Alistair Cockburn)](https://alistair.cockburn.us/hexagonal-architecture/)
- [MVC (MDN Web Docs glossary)](https://developer.mozilla.org/en-US/docs/Glossary/MVC)
