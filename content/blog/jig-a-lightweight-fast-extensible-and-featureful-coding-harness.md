---
title: "jig: a lightweight, fast, extensible, and featureful coding harness"
date: 2026-12-11T21:04:00-06:00
---
Over the last couple of months I've been working on a new personal side project, a coding harness called [jig](https://tangled.org/gpanders.com/jig). Now I know that writing a coding harness is one of the least original things to do these days. [Everyone](https://maki.sh) [is](https://nullprogram.com/blog/2026/10/31/) [doing](https://nanocode.xyz) [it](https://github.com/dirge-code/dirge). Despite the lack of originality, I've been having quite a bit of fun working on it. More fun than I've had working on software in a long time!

## The setup

First, why make my own harness? The origin story here is similar to all the others: I wasn't satisfied with the existing options (though to be fair, I didn't learn about many of the other existing options until _after_ I had already started on jig). My very first harness was OpenCode v1. I later switched to [pi](https://pi.dev) and was very happy with it -- for a while. pi felt to me like the Neovim of harnesses: un-opinionated, minimal, and highly extensible and configurable. You could tweak it to match your *exact* workflow - which is what I did. I experimented and tried things and molded pi to work exactly how I wanted it.

However I was becoming increasingly frustrated at pi's limitations. While pi is [open source](https://github.com/earendil-works/pi), it is very difficult to contribute to. Issues and PRs are auto-closed and rarely get any response at all. This is understandable, pi is a hugely popular project and the maintainers are undoubtedly flooded with AI generated slop issues and pull requests, so I am not surprised that they have such a strict policy. But this policy means that any time I ran into an upstream bug or a feature gap, I was out of luck. I had to work around it, patch pi, or just live with it.

My other gripe is that pi, like a lot of modern tooling (unfortunately), is written in Typescript and runs under Node. I personally find it a bit irritating that in the world of agents, when we have the ability and the tools to write the fastest, most resource efficient software with the least amount of effort ever required by a programmer, that so much tooling is using web technology for non-web use cases.

Node is fast for what it is. I know that Javascript runtimes are some of the most heavily optimized programs in the world, and there is some fantastic engineering there. But our tools should be as small and as fast as possible so that we can save our precious system resources for doing the real work!

So I decided that I would write my own harness. I would do it my way, to match my workflow, and be guided my own values and philosophies. Thus came jig.

The results justify the choice. Aside from the benefits of having my own tool that matches my own workflow, the improvements in resource usage across the board are a real win. The table below shows the results of a benchmark I ran on my laptop (MacBook M5 Pro) comparing vanilla pi and jig (the full results and methodology are published [here](https://gist.github.com/gpanders/fd3e2e07d5af5714965bd67f73d41249)).

| Benchmark | pi | jig |
| --- | ---: | ---: |
| Installed size, excluding dependencies | 121 MiB | 36 MiB |
| Startup with a fresh profile | 224 ms | 9.7 ms |
| Idle memory (RSS) | 116 MiB | 12 MiB |
| CPU time for 50 short turns | 517 ms | 154 ms |
| Resume a 200-turn session | 195 ms | 13.4 ms |
| That session on disk after exit | 366 KiB | 67 KiB |

## So what's the big idea?

Here's the elevator pitch for jig: jig is a small, fast, extensible, and featureful coding harness. It can be extended with Lua. The on-disk binary size is less than 10 MB (even less if you don't compile in the bundled TUI or web UI). It replays transcripts incredibly fast, even very long ones. It can be hot reloaded, so you can tweak (or even rebuild) jig and reload it without interrupting your sessions. It supports subagents, MCP, multiple UIs (for multi-user sessions or single-user sessions with multiple views). You can run hundreds of jig sessions concurrently without your system breaking a sweat (the load from the agent's tool calls will become the bottleneck long before jig itself).

jig is heavily inspired by Neovim, both architecturally and philosophically. Like Neovim, jig has a separate "core" which speaks a standard protocol to any connected client or UI. jig is UI agnostic: it comes bundled with a TUI and a web UI, but these can be thought of as reference TUIs. You can create a UI in [Neovim](https://tangled.org/gpanders.com/jig.nvim), or a native macOS app (which I plan to do soon). Anything that implements jig's protocol can talk to jig (including jig itself: jig has a headless CLI client that can talk to other jig sessions, which can be used to orchestrate scripts and other workflows).

![jig's builtin web UI](/media/jig-web-ui-dark.webp "jig's builtin web UI showing an agent-generated walkthrough as a surface")

![jig's TUI](/media/jig-tui.webp "jig's builtin TUI showing the same conversation and surface. Note how the content adapts to the UI (box drawing characters instead of HTML)")

jig is extended with Lua and has a rich extension API so you can customize it with your own behavior, tools, hooks, or anything else you can think of. Agents can write and execute their own Lua scripts in a sandboxed VM to orchestrate complex dynamic workflows between other agents and tool calls, without polluting their own context.

Unlike Neovim, however, jig does not assume a UI implements a fixed cell grid. jig is truly UI agnostic, so the jig core must work with any UI that implements the protocol. In order to communicate rich information for things like tool calls (to show syntax highlighting, or diffs, or images, etc) jig negotiates MIME content types with attached clients. For example, the web UI tells jig that it can accept `text/html` and a large range of image types. Tool call implementations render their results as MIME bundles, and the core sends the appropriate bundle to each UI, based on what it accepts (jig doesn't yet have any concept of "capability negotiation", but it's a similar concept).

jig's power and flexibility comes from its design. It implements a few core primitives that compose together well, things like the agent tree, jobs as background tool calls, Lua as both the agent facing scripting layer and extension API, MIME bundles to represent rich content in a UI agnostic way, "surfaces" to show arbitrary rendered content (visualizations, code walkthroughs, web pages, etc.), and custom "actions" that let UIs implement their own behavior, triggered by the core (or a tool call, or a Lua script).

Finally, jig is really fast, and very resource efficient. The jig website publishes [automated benchmarks](https://jig.gpanders.com/docs/benchmarks) that show jig's CPU usage (estimated by instruction count) and memory usage for a variety of different tasks, updated on every commit in CI. With jig the bottleneck is always the network/provider, never the harness.

## Pushing the TUI to the limit

I'm a terminal guy ([if you haven't heard](https://www.youtube.com/watch?v=N7QX9XlLljM&themeRefresh=1)). I like working in the terminal, it fits my mental model of how a computer works and the ease of composing different tool outputs and navigating around different workspaces works well for me.

So naturally I decided early on that jig would have its own TUI. As I mentioned earlier, jig is UI agnostic, so it is not correct to say that jig is a "terminal based coding harness". It bundles the TUI with it, and the TUI is the "default" way of using jig, but jig can be compiled without the TUI and used with only the core to support alternative UIs just as easily.

One of my goals with jig's TUI was to push the terminal to its limits in terms of capabilities. This dovetails nicely with projects like Ghostty, Rex, and Kitty. Mitchell Hashimoto (Ghostty) and Kovid Goyal (Kitty) are both pushing the terminal as a platform. There are many archaic things about the terminal, but there is a reason it remains to this day a popular platform for software development. It's powerful and flexible, and it can do a lot more than most people realize.

So jig supports images (with the kitty graphics protocol), selection regions (to highlight and select text in a given region, e.g. a table cell, without selecting the unrelated content around it), [pasting complex data types from the clipboard](https://sw.kovidgoyal.net/kitty/clipboard/) (e.g. copy an image to your clipboard and paste it into the prompt in jig and the agent sees the image data directly in your response, without an extra read tool call and wasted turn), scrolling, splits, tabs, desktop notifications, mouse support (clickable widgets, including changing the shape of your cursor to indicate clickable elements), [program status](https://www.superlogical.com/rex/docs/build/program-status), etc. And it will continue to add more capabilities as they are added.

This means that to fully realize the power of jig's TUI one must use a terminal that implements all of these features. Any terminal that uses libghostty works (Ghostty, Rex) as does Kitty. Since I'm the only one using jig, I build it for what I use.

## Multiplayer and multi-viewer

Because jig is UI agnostic and can accept connections from multiple clients at once, it natively supports "multiplayer" sessions. Multiple users can have a UI open and connected to the same jig session, allowing multiple people to share a single session.

Or a single user can have multiple views/UIs on a single session. I use this workflow myself a lot personally. I use both the bundled TUI and web UI, depending on what I'm working on. If I'm doing code review or want my editor open, I'll use the TUI. If I want to look at an interactive visualization or something else better suited to the browser, I'll use the web UI. I can have both open at the same time and seamlessly navigate between them. [jig.nvim](https://tangled.org/gpanders.com/jig.nvim) implements a jig UI as a Neovim extension, so I can even use jig directly in my editor.

Becuase jig is UI agnostic, every UI can feel native to its own platform and use its own idioms and conventions, without being forced into a shape or behavior it doesn't want to use. So the TUI feels like a TUI app: it's keyboard driven and primarily text based. The web UI feels like a web app: it's primarily mouse driven and uses idioms and conventions native to the web. And a Neovim UI can use idioms and conventions that Neovim users are used to (for instance, the agent can highlight text in a source buffer with virtual text, or add multiple cursors, etc.) And because every user can use their own UI, everyone can work in the way that suits them best.

## Testing, verification, and design artifacts

One of the most fun and interesting parts of working on jig has been experimenting with new review and verification ideas. Jig uses deterministic simulation testing (DST) via a library called [Marionette](https://github.com/sb2bg/marionette) to test for a variety of different failure scenarios. It uses Zig's builtin fuzzing mechanism. Eventually it will include UI fuzz testing with [Bombadil](https://antithesishq.github.io/bombadil/index.html) for both the bundled TUI and web UI, as well as Lean and/or TLA+ proofs to verify correctness of parts of the program.

One of the _coolest_ things about jig (in my opinion) is that you can interact with _real jig code_ in the docs website as interactive visualizations compiled into WASM. For example, [this page](https://jig.gpanders.com/docs/machine) shows the state machine that drives the agent loop (arguably the most important part of a coding harness), and this is running _real jig code compiled to WASM and running in the browser_.

In fact, all of the visualizations on this page are *also* running real jig
code as WASM modules. Try them out!

{{< jig "machine" >}}

The documentation is full of visualizations. For example, the [protocol explorer](https://jig.gpanders.com/docs/protocol), the [module map](https://jig.gpanders.com/docs/map), a demo of how [jig handles disk faults](https://jig.gpanders.com/docs/journal-sessions-on-disk-and-restart) (this example runs Marionette _and_ jig code in the browser as WASM modules, so it's a real DST simulation with fault injection against actual jig code), and the ["outbox"](https://jig.gpanders.com/docs/protocol-and-transport), which shows how jig's core communicates with a client that reads at different speeds.

{{< jig "journal" >}}

{{< jig "outbox" >}}

This testing, verification, and analysis work has been instrumental in helping me to better understand jig without needing to closely examine the code and have confidence that it works as it should.

## What's next?

The plan for jig is to just keep using it and making it better. I don't expect anyone to use it except for me. But it's been a great testbed for experimentation. I have so many ideas that I want to explore. I've learned a lot from working on this and plan to learn even more.

If you're interested, try out [jig for yourself](https://tangled.org/gpanders.com/jig) and let me know what you think!
