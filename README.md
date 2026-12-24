# A tour of Blood

[Start the tour](https://kamellperry.github.io/blood-tour/) and change the greeting in the first program. Press **Run** to see what changed. No installation needed.

This community guide follows a record shop through its first sale, then explores ownership, services, failures and concurrency. Each lesson has an exercise and a hint. The [syntax reference](https://kamellperry.github.io/blood-tour/#syntax-at-a-glance) is there when you forget how to write something.

## How it runs

Blood 0.0.22 compiled the original programs to WebAssembly. The page runs them in a worker with a small WASI adapter for output. Edits and test blocks run in a teaching interpreter. It supports the examples, runs tasks sequentially and uses an in-memory filesystem. It can miss errors or reject valid Blood. Use [Blood itself](https://github.com/anomalyco/blood#get-started) to check types, ownership and effects.

The page keeps edits and progress in browser storage. It sends no code to a server. For offline use, [download the complete HTML file](https://github.com/kamellperry/blood-tour/raw/main/docs/index.html) and open it in a browser.

## Edit the guide

Change the lessons in `src/lessons.js` or the introductory and reference pages in `src/book.js`. The layout lives in `src/index.html`, `src/tour.css` and `src/app.js`. With [Bun](https://bun.sh/) installed, run the following from the repository root.

```sh
bun run build
```

This runs the tests and writes a self-contained `docs/index.html`. Open that file directly to preview your change. GitHub Pages serves the `docs` folder on `main`. Commit the rebuilt page with your source edits.

If you change a Blood example, install Blood 0.0.22, Clang with WebAssembly support and `wasm-ld`. Run `bun run wasm` before the build. This regenerates `src/programs.js` from the example sources. Set `BLOOD_BIN`, `BLOOD_CC` and `BLOOD_WASM_LD` to absolute executable paths if needed. The tests compare both runtimes with the expected output for every program.

[Blood](https://github.com/anomalyco/blood) is a project of Anomaly. This tour is independently maintained. See [the upstream notices](notices/) for the Blood runtime and related materials.
