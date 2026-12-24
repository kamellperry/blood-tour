# A tour of Blood

[Start the tour](https://kamellperry.github.io/blood-tour/) and change the greeting in the first program. Press **Run** to see what changed. No installation needed.

This community guide follows a record shop through its first sale, then explores ownership, services, failures and concurrency. Each lesson has an exercise and a hint. The [syntax reference](https://kamellperry.github.io/blood-tour/#syntax-at-a-glance) is there when you forget how to write something.

## How it runs

The original examples are precompiled WebAssembly. When you run an edit, the page loads the Blood 0.0.22 checker and evaluation VM in a Web Worker. The checker compiles the program to Blood’s intermediate representation, which the VM executes. Each run starts with fresh memory. Code and progress stay in your browser.

[Save the offline edition](https://kamellperry.github.io/blood-tour/offline.html) to run the examples without a connection. It includes the compiler.

The browser supports one file in the `tour` namespace. It uses a small library for the examples and captures output in memory. Tasks run sequentially. It has no access to your files or native processes. Run [Blood locally](https://github.com/anomalyco/blood#get-started) for the full standard library and multi-file projects.

## Edit the guide

Change lessons in `src/lessons.js` or the introductory and reference pages in `src/book.js`. The layout lives in `src/index.html`, `src/tour.css`, and `src/app.js`.

[GitHub Actions](https://github.com/kamellperry/blood-tour/actions/workflows/compiler.yml) builds the tour on a hosted Linux runner. It downloads a checksum-verified release and the matching source revision, then builds `compiler/runner.blood` inside that checkout. The runner uses Blood’s in-memory checker and VM. The workflow caches the Wasm module separately from the library in `compiler/lib`. Changes to lesson code also trigger a new build of the original programs.

The workflow checks edited programs and opens the offline edition in Chrome before publishing to GitHub Pages on `main`. For a local preview, download the `browser-compiler` artifact, place `blood.wasm` in the repository root, and run the following with [Bun](https://bun.sh/).

```sh
bun install --frozen-lockfile
bun run build
```

Open `.build/site/offline.html` or serve `.build/site` over HTTP.

[Blood](https://github.com/anomalyco/blood) is a project of Anomaly. This tour is independently maintained. See the [upstream notices](notices/) for the compiler, runtime, and adapted library sources.
