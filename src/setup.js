import { listing, shell, table } from './pages.js'

export const packages = [
  {
    slug: 'packages',
    title: 'Share code between packages',
    keywords:
      'modules dependency import export library workspace.blood package.blood deps path packages std add install',
    intro:
      'A second source file is enough to organize one program. When two programs need the same code, give that code its own package. The compiler can then check and test it independently.',
    sections: [
      [
        'Create an application and a library',
        'Start outside any existing package. A workspace is a directory that tells Blood which packages belong together. These commands create an empty one, a library, and an application.',
        shell('blood new tools --workspace\ncd tools\nblood new clocklib --lib\nblood new app'),
        'The library has a file called `lib.blood` with a public function named `greet`. It has tests and no entry point. The application has a `main.blood` and a manifest that names its entry point. Replace the empty members list in the workspace file.',
        listing('Workspace { members: ["clocklib", "app"] }', 'workspace.blood'),
      ],
      [
        'Declare which package uses which',
        'Being neighbors lets you work on both packages together. To let the app use the library, add a dependency from the app. Run these commands from the workspace root.',
        shell('cd app\nblood pkg add ../clocklib\nblood pkg why clocklib'),
        'Open `app/package.blood`. Look for a dependency whose path points at the local library. That path tells the compiler where to find the package. A function’s namespace still tells you how to call it.',
        'Replace the entire application source file. Leave the generated library alone.',
        listing(
          'namespace app\n\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {\n    std.sys.Stdio.write_out(clocklib.greet())?\n}',
          'app/main.blood',
        ),
        'Return to the workspace root. Name the application entry explicitly so the command says which program to start.',
        shell('cd ..\nblood check\nblood test\nblood run app.main'),
        'You should see `hello from clocklib`. Change the library greeting and run both the test and the application again. You can now see who depends on that text.',
      ],
      [
        'Use a published package',
        'The standard library is already available. If the application needs the separate csv library, change into the application directory first. Blood can download this package from GitHub, so the first run may need a network connection.',
        shell('cd app\nblood pkg add csv\nblood pkg lock\nblood pkg why csv'),
        'The manifest describes dependencies and `package.lock` records the resolved versions. Keep both with your source. Before granting a dependency filesystem or network access, read the [package guide](https://github.com/anomalyco/blood/blob/v0.0.22/docs/guide/packages.md) for how permissions travel through dependencies.',
      ],
    ],
  },
]
export const setup = [
  {
    slug: 'editors',
    title: 'Editor setup',
    keywords:
      'VS Code vscode cursor Zed Neovim lsp autocomplete syntax highlighting extension language server',
    intro:
      'Open the folder that contains `package.blood`. An editor needs the package to find definitions in other files. You can work through the book in any editor that saves plain text.',
    sections: [
      [
        'Check the terminal first',
        shell('blood --version\nblood check'),
        'If these commands work in your usual terminal but fail inside the editor, check the editor’s search path. Restart it after [installing Blood](#installation). A language server also needs to find the same compiler.',
        'The [release source](https://github.com/anomalyco/blood/archive/refs/tags/v0.0.22.zip) contains the [editor integrations](https://github.com/anomalyco/blood/tree/v0.0.22/editors). Extract the archive outside your project. The paths below start in the extracted folder.',
      ],
      [
        'VS Code and compatible editors',
        'The TextMate grammar supplies syntax coloring and bracket rules. To package it with [Bun](https://bun.sh/), use a terminal in the extracted source directory.',
        shell('cd editors/textmate\nbun x @vscode/vsce package'),
        'In the Extensions menu, choose **Install from VSIX** and select the file you built. Reopen a `.blood` file and check the language name in the status bar.',
      ],
      [
        'Zed',
        'Use the command palette to run `zed: install dev extension`. Select the `editors/zed` directory containing `extension.toml`. Open a Blood source file and check that Zed recognizes the language.',
        'The extension included in this release handles highlighting. The independent [shardmods extension](https://github.com/shardmods/zed-blood) also integrates a language server. If you choose it, review its installation steps and the helper it runs before enabling it.',
      ],
      [
        'Neovim and other editors',
        'Follow the [Neovim instructions](https://github.com/anomalyco/blood/tree/v0.0.22/editors/nvim) to register the file type and Tree-sitter parser. For an editor that supports a custom language server, use these settings.',
        table(
          ['Setting', 'Value'],
          ['Command', '`blood`'],
          ['Argument', '`lsp`'],
          ['Project marker', '`package.blood`'],
        ),
        'The editor starts the server. To check navigation, open the generated [starter project](#your-first-project) and use Go to Definition on the call to `greet()` in `main`. You should land on the declaration. Highlighting alone can’t perform that jump.',
      ],
    ],
  },
  {
    slug: 'agents',
    title: 'Coding agents',
    keywords: 'AI agent skill SKILL.md AGENTS.md assistant Claude Codex Gemini',
    intro:
      'If you work with a coding agent, give it a way to check the version you’re running. Blood is changing quickly. A plausible answer from another release may fail in your package.',
    sections: [
      [
        'Give it the project context',
        'Start in the package root. A new project includes `AGENTS.md` with commands for exploring the language. If your tool doesn’t discover that file, point it there explicitly. The [Blood skill](https://github.com/anomalyco/blood/blob/v0.0.22/skills/blood/SKILL.md) describes the workflow in more detail.',
        'Ask the agent to run these commands and show which signature it used. You can run the same commands yourself. Run `show` and `map` from the directory containing `package.blood` or `workspace.blood`.',
        shell(
          "blood --version\nblood guide list\nblood show std.Vec.push --sig\nblood map 'std.Vec.*' --sig",
        ),
      ],
      [
        'Ask for an explanation',
        'If you’re learning borrowing, try a narrow request. “Reproduce the error with blood check. Show which variable owns the value, where the borrow starts, and where I use it last. Leave the files alone.”',
        'Read the two affected lines before trying a fix. A clone can silence an ownership error, but it can also duplicate a large list when changing the order of two calls would do.',
      ],
      [
        'Check a proposed change',
        'For a behavior change, ask for an example that fails first. Run it on the original program. Then inspect the patch and run the test again. Use `blood check` to cover the rest of the package and try the command or interface a user will actually see.',
        'The [tools reference](#tools-and-diagnostics) explains how to inspect callers, select one test, and look up a compiler diagnostic.',
      ],
    ],
  },
]
