---
slug: what-is-a-dockerfile
language: en
title: What do you know about a Dockerfile?
label: Dockerfile
difficulty: medium
tags: [docker, dockerfile, devops]
verified: 2026-12-02
---

A Dockerfile is a plain-text script of instructions that Docker reads to build an **image**: a packaged filesystem with your application, its runtime and its dependencies. From an image you run **containers**, which are isolated processes that start from it. The Dockerfile makes the way your app is packaged repeatable, so it runs the same on a laptop, in CI and in production.

## A typical Dockerfile for a Node.js app

```dockerfile
# syntax=docker/dockerfile:1

# Stage 1: build
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: the small image that runs
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

You build and run it with:

```bash
docker build -t my-api .
docker run -p 3000:3000 my-api
```

This is an illustrative example, not a ready-made file for any particular project.

## The main instructions

| Instruction                      | What it does                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `FROM`                           | sets the base image of a build stage; a Dockerfile starts with it                                                    |
| `RUN`                            | runs a command at build time and saves the result as a new layer                                                     |
| `COPY`                           | copies files from the build context (or from another stage) into the image                                           |
| `ADD`                            | like `COPY`, but can also fetch URLs and Git repositories and extract local tar archives; use `COPY` for plain files |
| `WORKDIR`                        | sets the working directory for the instructions that follow, and creates it if needed                                |
| `ENV`                            | sets environment variables that stay in the image and in running containers                                          |
| `ARG`                            | a build-time variable, passed with `--build-arg`; unlike `ENV` it is not left in the final image                     |
| `EXPOSE`                         | documents which port the container listens on; it does not publish it (you still use `-p` or `-P` when running)      |
| `USER`                           | sets the user (and group) for the following instructions and for the running container                               |
| `CMD` / `ENTRYPOINT`             | what runs when the container starts                                                                                  |
| `VOLUME`, `LABEL`, `HEALTHCHECK` | a mount point for external data, metadata, and a command that checks the container's health                          |

## `CMD` versus `ENTRYPOINT`

`ENTRYPOINT` sets the executable the container runs, the part you normally keep fixed. `CMD` supplies the default arguments (or the default command when there is no `ENTRYPOINT`). Arguments given to `docker run` replace `CMD`, but are added after an `ENTRYPOINT` in exec form. Only the last `CMD` and the last `ENTRYPOINT` count.

**Exec form versus shell form:** `["node", "dist/index.js"]` (a JSON array) runs the program directly, with no shell, so it becomes process 1 and receives stop signals, which allows a clean shutdown. This is the preferred form. The shell form (`CMD node dist/index.js`) runs under `/bin/sh -c`, expands variables, but does not pass signals properly unless you prefix the command with `exec`.

## Layers and the build cache

Each `RUN`, `COPY` and `ADD` creates a layer, and Docker reuses a layer from the cache on later builds when nothing relevant has changed. A change invalidates that layer and every layer after it. That is why the example copies `package.json` and runs `npm ci` **before** copying the rest of the source: your code changes all the time, your dependencies rarely do, so the slow install step stays cached.

## Multi-stage builds

A Dockerfile can have several `FROM` lines, each starting a new stage. You compile in one stage, with all the build tools, and copy only the results into the last stage with `COPY --from=build`. The final image is smaller and has fewer things an attacker could use.

## Good practices

- **Use a small, trusted base image** (official or verified), and pin its version. Pinning to a specific version or digest gives reproducible builds, but then you must update it yourself (tools such as Dependabot can help). Rebuild regularly to pick up security patches (`--pull` fetches a fresh base).
- **Add a `.dockerignore`** to keep `node_modules`, `.git`, `.env` files and other things that do not belong out of the build context, with patterns like `.gitignore`.
- **Do not run as root:** create or use a non-root user and switch with `USER`. The official Node images include a `node` user.
- **Install only what you need,** which makes the image smaller and reduces the attack surface.
- **Combine related `RUN` commands** (for example update and install in the same step) so a stale cache cannot give you outdated package lists.
- **Keep containers disposable:** easy to stop, destroy and replace, with one main job each.
- **Never put secrets in `ARG`, `ENV` or `COPY`:** their values stay in the image, where anyone with access to it can find them. Use build secrets (`docker build --secret` with `RUN --mount=type=secret`), and pass runtime secrets when you start the container.

```
# .dockerignore
node_modules
.git
.env
dist
```

## References

- [Dockerfile reference (Docker documentation)](https://docs.docker.com/reference/dockerfile/)
- [Building best practices (Docker documentation)](https://docs.docker.com/build/building/best-practices/)
- [Build secrets (Docker documentation)](https://docs.docker.com/build/building/secrets/)
