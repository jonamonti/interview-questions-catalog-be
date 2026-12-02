---
slug: what-is-a-child-process
language: en
title: What is a child process?
label: Child process
difficulty: medium
tags: [node, child-process, concurrency]
verified: 2026-12-02
---

A child process is a separate process that your program starts to run another program or script. In Node.js the `node:child_process` module does this: your code is the parent, the new process is the child, and the two can exchange data. Each child has its own memory and runs independently of the parent's event loop.

## Why use one

- Run an external program or command-line tool (`git`, `ffmpeg`, a shell script) from Node.
- Do CPU-heavy work in another Node process so it does not block the parent's event loop.
- Isolate risky work: if the child crashes, the parent keeps running.

## The main functions

| Function                                | What it does                                                                | Output                                                    |
| --------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------- |
| `spawn(command, args)`                  | starts a process; the basic building block                                  | streams: you read `stdout` and `stderr` as data arrives   |
| `exec(command, callback)`               | runs a command line inside a shell                                          | buffered: you get everything in one callback when it ends |
| `execFile(file, args, callback)`        | like `exec`, but runs the program directly, without a shell                 | buffered                                                  |
| `fork(modulePath)`                      | starts another Node.js script, with a message channel between the processes | streams, plus messages                                    |
| `spawnSync`, `execSync`, `execFileSync` | blocking versions that wait for the process to exit                         | returned when done                                        |

```js
const { spawn, exec, execFile, fork } = require("node:child_process");

// spawn: stream the output as it comes
const child = spawn("node", ["-e", "console.log('hello'); process.exit(3)"]);
child.stdout.on("data", (data) => console.log("stdout:", data.toString()));
child.on("close", (code) => console.log("exit code:", code)); // 3

// execFile: run a program and get its buffered output
execFile("node", ["-v"], (error, stdout) => console.log(stdout.trim()));

// exec: runs inside a shell, so pipes and globbing work
exec("ls | wc -l", (error, stdout) => console.log(stdout.trim()));
```

`fork` is `spawn` specialised for Node.js scripts. It opens a message channel (IPC), so the two processes can talk with `send()` and the `message` event:

```js
// parent.js
const worker = fork("./worker.js");
worker.on("message", (message) => console.log("from child:", message));
worker.send({ task: "start" });

// worker.js
process.on("message", (message) => {
  process.send({ received: message.task });
});
```

## Differences that matter

- **Streaming or buffering:** `spawn` and `fork` stream the output. The `exec` functions buffer it, and by default they cap it at 1 MB; if the output is bigger, the child is terminated and the output truncated.
- **Shell or not:** `exec` always uses a shell. `execFile` and `spawn` do not, unless you set the `shell` option.
- **Blocking or not:** the `Sync` versions block the event loop until the child exits, which is fine in a script and bad in a server.
- **Cost:** every forked Node.js process has its own memory and its own V8 instance, so starting many of them is expensive.

## Security: never put user input in a shell command

The Node.js docs warn never to pass unsanitized input to `exec()` (or to anything run with a shell). Characters such as `;`, `&&` or `$(...)` let an attacker run any command. Pass the arguments as an array to `spawn` or `execFile`, which do not use a shell:

```js
// Dangerous: a filename like "x; rm -rf ~" runs a second command
exec(`cat ${filename}`);

// Safe: the filename is one argument, never parsed by a shell
execFile("cat", [filename], callback);
```

## Other ways to run work in parallel

A child process is a full separate process. Two related options:

- **`worker_threads`** run JavaScript in parallel threads inside the same process. They suit CPU-intensive work (not I/O, which Node already handles well), and unlike child processes they can share memory, using transferred `ArrayBuffer`s or a `SharedArrayBuffer`. For repeated tasks, use a pool of workers, because creating a worker for each task can cost more than it saves.
- **`cluster`** runs several copies of a Node.js server as separate processes that share one port, so the application can use several CPU cores. It is built on `child_process.fork()`. The Node.js docs suggest `worker_threads` instead when you do not need process isolation.

Which one fits depends on whether you need isolation (processes) or cheap sharing of data (threads).

## References

- [Child process (Node.js documentation)](https://nodejs.org/api/child_process.html)
- [Worker threads (Node.js documentation)](https://nodejs.org/api/worker_threads.html)
- [Cluster (Node.js documentation)](https://nodejs.org/api/cluster.html)
- [Don't block the event loop (Node.js documentation)](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop)
