# The Blood Book

[Read the book](https://kamellperry.github.io/blood-tour/) · [Write a program](https://kamellperry.github.io/blood-tour/#playground) · [Standard library](https://kamellperry.github.io/blood-tour/std/) · [Look up a vector function](https://kamellperry.github.io/blood-tour/#vec-methods)

A community book for people learning [Blood](https://github.com/anomalyco/blood) 0.0.23. If you’ve used variables, functions and loops, you have enough background to start.

## Learn by building a timer

Start with [Hello, world!](https://kamellperry.github.io/blood-tour/#hello-blood) in your browser. Then [create a package](https://kamellperry.github.io/blood-tour/#your-first-project), [write a test that catches a mistake](https://kamellperry.github.io/blood-tour/#writing-your-first-test) and [move a function into a second file](https://kamellperry.github.io/blood-tour/#multiple-files). The project grows into a [countdown command](https://kamellperry.github.io/blood-tour/#clock) you can run from a terminal.

The chapters in between explain what the compiler checks, why a borrow can become invalid and how to test code that uses files or clocks. After the timer, try [drawing a grid](https://kamellperry.github.io/blood-tour/#separate-a-message-from-its-destination), [reading keys](https://kamellperry.github.io/blood-tour/#keyboard) or [building a seat map](https://kamellperry.github.io/blood-tour/#practice).

## Run examples

The playground keeps separate drafts for your own program, a blank file and a program with a test. **Open in playground** copies the current example. **Download** saves the selected file as `main.blood`. Drafts and progress stay in your browser. Clearing site data removes them.

Unchanged chapter programs run as precompiled WebAssembly. A worker prepares the Blood compiler and evaluation VM in the background when you open an editor. With Data Saver on, it waits for an edit or test to run. When Cache Storage is available, the worker keeps complete 512 KiB blocks of the compressed compiler, resumes with an HTTP range request and verifies the assembled file against the build’s SHA-256 digest.

Edits and tests use Blood’s in-memory checker and VM. Each run starts with fresh memory. The browser accepts one file, captures output, runs tasks sequentially and provides a subset of the standard library. Use the local toolchain for multiple files, terminal input, your filesystem and the full library. See [Running in the browser](https://kamellperry.github.io/blood-tour/#how-the-tour-works) for the offline download and limits.

## Work on the book

- `src/guide.js` orders the chapters. Each chapter module contains prose, listings and any editable programs. `src/pages.js` builds the content blocks.
- `src/reference.js` contains the reference pages. `src/vec.js` pairs examples with public signatures from `src/vec-signatures.json`.
- `src/index.html`, `src/tour.css` and `src/app.js` render the reading view and playground. Keep slugs stable for bookmarks and saved drafts. `src/previous.json` records the old examples so edited copies can still be opened.
- `compiler/lib` contains the browser library. `compiler/runner.blood` connects the checker and evaluation VM to a browser worker.

### Preview and verify

Download the `browser-compiler` artifact from a successful [build](https://github.com/kamellperry/blood-tour/actions/workflows/compiler.yml), extract `blood.wasm` to the repository root and install [Bun](https://bun.sh/). The browser check also needs Chrome.

```sh
bun install --frozen-lockfile
bun run build
bun tools/browser.mjs
```

Open `.build/site/offline.html` or serve `.build/site` over HTTP. With Blood 0.0.23 installed, check the printed project steps and vector reference separately.

```sh
bun tools/check-book.mjs
bun tools/vec.mjs
```

The project check runs the book’s commands, including the tests that should fail before you fix them. On macOS and Linux with glibc, it uses up to two workspaces under `.build/check-book/`. A third check exits if both are busy. A child process that outlives the checker keeps its workspace locked until it exits.

Each retry runs `blood new` again. Blood 0.0.23 keeps stores outside the checkout, so each workspace reuses its own directory under `$BLOOD_CACHE_DIR/check-book/` (by default `~/.cache/blood/check-book/`). The checker keeps distinct versions of generated files under `previous/`. Keep your own files outside these workspaces. Before each project, the checker stops if the workspace and its cache together have reached 1.5 GiB. A single project can exceed that threshold. Inspect the reported paths before retrying. The checker leaves older `.build/readthrough-*` directories alone.

The vector check compares the public signatures to `blood map`, runs the standalone tests and type-checks helpers that require a real descriptor. Use `bun tools/vec.mjs --refresh` only when updating that signature snapshot.

If you change an editable program, rebuild `src/programs.js` with `bun run wasm` using Blood, Clang and wasm-ld, or use the `compiled-examples` artifact produced by the workflow when sources change. The browser tests check both the precompiled and edited versions.

### Look up a type or function

Choose **Standard Library** beside Playground or open `.build/site/std/offline.html` directly. Search by name, such as `Vec.push`, or by task, such as “read a file”. Press `/` to start a search and Enter to open the first result. A page with **Run test** uses the browser compiler. For a native example, download `example.blood` into a package named `tour` and run the command on its page.

The reference has its own index under `src/std`. The book and reference share the compiler download. Each offline file embeds the compiler and can run on its own. Keep the two downloads in the same folder with their original names to use the links between them.

### Verify the reference

Run these commands from the repository root after building the book with the matching Blood release.

```sh
bun tools/std/catalog.mjs
bun tools/std/verify.mjs --isolated
bun tools/std/browser.mjs --all
```

The catalog check compares the saved public names, signatures, comments and members with `blood map` and `blood show`. To update it, set `BLOOD_SOURCE` to the matching Blood source checkout and run `bun tools/std/catalog.mjs --refresh`. The source tree supplies the line numbers for the source links.

The example check runs the native tests, type-checks helpers that need open file descriptors and compares browser support with `src/std/browser.json`. Use `--isolated` to check each download in a package by itself. After changing examples, use `--refresh` to record which ones passed in the browser compiler. Rebuild the site before checking it in Chrome. The browser check covers navigation, search, downloads, editing and offline use. With `--all`, it also runs every enabled test on the built page. Set `STD_SITE=https://kamellperry.github.io/blood-tour/` to check the published pages as well as the local offline files.

### Publishing

GitHub Actions builds the compiler from pinned Blood sources with a checksum-verified release on a hosted Linux runner. It caches the compiler separately from the browser library. A successful build on `main` publishes the static site to GitHub Pages after the tests and Chrome checks pass.

When upgrading Blood, update the release, revision and archive checksum in the workflow and regenerate the catalog. Run the workflow on a branch first. It rebuilds every lesson if the compiler version changes, even when the source is identical. Copy `programs.js` from the `compiled-examples` artifact to `src/` and use the matching `browser-compiler` artifact for the checks above.

[Blood](https://github.com/anomalyco/blood) is a project of Anomaly. The Blood Book is independently maintained. See the [upstream notices](notices/) for the compiler, runtime and adapted library sources.
