# `sammaji/markdown-preview.nvim` changelog

## v0.3.2

#### Security
- Updated the preview server's `serde_json` and Tokio dependencies to fix
  JSON parsing vulnerabilities and an I/O safety issue.
- Updated Mermaid and Next.js in the preview, along with the documentation
  and test dependencies, to address vulnerabilities reported by Dependabot.
- The preview strips scripts, inline event handlers and other unsafe HTML
  and SVG from rendered Markdown. Mermaid diagrams always use strict mode,
  even if `maid.securityLevel` is set to a less restrictive value.
- The Unix and Windows installers verify the archive's SHA-256 checksum
  before extracting the server. If verification fails, the existing binary
  stays in place. Unix needs `sha256sum`, `sha256` or `shasum`.
- New releases include `SHA256SUMS` and GitHub build provenance attestations.
  Published archives can no longer be replaced.
- Dependabot checks for version updates weekly and opens security fixes as
  they become available. CI checks dependency changes, scans the code and
  workflows, and tests how the preview and installers handle unsafe input.

#### Authors
- [@sammaji](https://github.com/sammaji)
- [@dependabot[bot]](https://github.com/apps/dependabot)

## v0.3.1

#### Added
- The page's width can be changed by dragging its left or right side (or
  with the arrow keys on a focused side). The browser remembers it, and a
  double-click on a side goes back to the default width
  ([#46](https://github.com/sammaji/markdown-preview.nvim/issues/46)).

#### Fixed
- `g:mkdp_page_title` no longer sometimes stays "Markdown Preview" when the
  page loads slowly.

#### Authors
- [@sammaji](https://github.com/sammaji)

## v0.3.0

#### Added
- Added Nixvim installation instructions (thanks [@xamcost](https://github.com/xamcost)!).
- LaTeX-style math delimiters: `\(...\)` for inline formulas and `\[...\]`
  for display equations, alongside the existing `$...$` and `$$...$$` markers.
  Escaped brackets around plain text, such as `\[1\]` or `\[TODO: fix\]`,
  stay text (thanks [@xeyownt](https://github.com/xeyownt)!).

#### Fixed
- `install.cmd` downloads through the proxy set in `HTTPS_PROXY`, `HTTP_PROXY`
  or `ALL_PROXY` (SOCKS proxies are skipped, PowerShell can't use them). Before,
  it ignored them and the download failed on Windows behind a proxy.
- The page no longer scrolls up and back down on a refresh when the cursor is
  below a diagram
  ([#40](https://github.com/sammaji/markdown-preview.nvim/issues/40)) (thanks [@amys94fr](https://github.com/amys94fr)!).
- On Windows, the preview opens in the browser again instead of failing with
  "Windows cannot find '\\'"
  ([#39](https://github.com/sammaji/markdown-preview.nvim/issues/39)).

#### Authors
- [@sammaji](https://github.com/sammaji)
- [@xeyownt](https://github.com/xeyownt)
- [@amys94fr](https://github.com/amys94fr)
- [@xamcost](https://github.com/xamcost)

## v0.2.0

#### Security
- The WebSocket refuses connections from other web sites, which could
  otherwise read the previewed buffer through `ws://localhost`.
- With `g:mkdp_open_to_the_world`, the preview URL carries a random token and
  the server answers pages, images and the WebSocket only with it (the page
  keeps it in a cookie). Share the whole URL.
- The assets endpoint now only serves images, audio and video. Before, any file
  the server could read was served, e.g. `/_local_image_/etc/passwd`, to anyone
  on the network with `g:mkdp_open_to_the_world`.

#### Changed
- The preview URL is the file's path relative to the editor's working
  directory, e.g. `/files/docs/guide.md`, instead of the buffer number. Files
  outside it and unnamed buffers keep `/page/<bufnr>`.
- The documentation now lives in [mkdp.sammaji.com](https://mkdp.sammaji.com).
- The page is styled with [shadcn/ui](https://ui.shadcn.com) theme variables,
  with shadcn's neutral theme as the default look, and GitHub's code colors
  in both themes. The page sets the `dark` class on `<html>` in the dark
  theme, as shadcn themes expect; `data-theme` is still set for custom CSS.
- Diagrams are drawn with the theme's colors - Mermaid (unless `maid` sets a
  `theme`), flowchart.js, sequence diagrams, Graphviz and PlantUML. Before,
  most drew black on white, unreadable in the dark theme.

#### Added
- `g:mkdp_theme_css`: a theme from [shadcn](https://ui.shadcn.com/themes) or tweakcn.com
  (Tailwind v3 and v4 formats). The theme can load font files from its own
  folder.
- `g:mkdp_browser` can be a list, run as a command with the URL appended, e.g.
  `{ "firefox", "-P", "work" }`
  ([iamcco#55](https://github.com/iamcco/markdown-preview.nvim/issues/55),
  [iamcco#639](https://github.com/iamcco/markdown-preview.nvim/issues/639),
  [iamcco#517](https://github.com/iamcco/markdown-preview.nvim/issues/517)).
- `require("markdown-preview").setup({ ... })` for Lua configuration, so
  lazy.nvim's `opts` works
  ([iamcco#705](https://github.com/iamcco/markdown-preview.nvim/issues/705)).
- `g:mkdp_on_start` (called with the preview URL) and `g:mkdp_on_stop` hooks.
- GitHub alerts: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and
  `[!CAUTION]` ([iamcco#663](https://github.com/iamcco/markdown-preview.nvim/issues/663),
  [iamcco#632](https://github.com/iamcco/markdown-preview.nvim/issues/632)).
- `preview_options.front_matter = "panel"` shows YAML front matter in a
  collapsible panel ([iamcco#521](https://github.com/iamcco/markdown-preview.nvim/issues/521)).
- A full-screen viewer for Mermaid diagrams: zoom, pan, fit and download as SVG.
- `maid = { layout = "elk" }` (or `layout: elk` in a diagram) uses Mermaid's
  ELK layout.
- Links to other markdown files work in the preview: clicking
  `[guide](docs/guide.md)` opens that file, showing its buffer if the editor
  has it open or the file from disk otherwise. Only files under the editor's
  working directory can be opened
  ([iamcco#58](https://github.com/iamcco/markdown-preview.nvim/issues/58),
  [iamcco#699](https://github.com/iamcco/markdown-preview.nvim/issues/699),
  [iamcco#683](https://github.com/iamcco/markdown-preview.nvim/issues/683)).
- Pre-built binaries for Linux arm64 and FreeBSD x64
  ([iamcco#287](https://github.com/iamcco/markdown-preview.nvim/issues/287),
  [iamcco#321](https://github.com/iamcco/markdown-preview.nvim/issues/321)).

#### Fixed
- WSL support: the browser is opened with `wslview`, then `cmd.exe`, then `xdg-open`,
  whichever exists, and a `g:mkdp_browser` Linux browser runs directly
  ([iamcco#710](https://github.com/iamcco/markdown-preview.nvim/issues/710),
  [iamcco#741](https://github.com/iamcco/markdown-preview.nvim/issues/741)).
  When nothing can open it, the error shows the URL.
- The log file is per user (`mkdp-nvim-<uid>.log`), so a file another user
  left no longer breaks logging
  ([iamcco#737](https://github.com/iamcco/markdown-preview.nvim/issues/737)).
- `g:mkdp_auto_close` works in Vim, where leaving a buffer unloads it.
- `:MarkdownPreviewStop` sometimes left the page showing "Disconnected"
  instead of "Preview stopped".
- 32-bit Linux no longer downloads the x86_64 binary; `install.sh` reports
  an unsupported system and exits with an error.
- A Mermaid diagram broken by an edit keeps showing its last good drawing,
  with the error above it, instead of flickering to an error while you type.
- `<details>` sections keep their open or closed state while you type
  ([iamcco#600](https://github.com/iamcco/markdown-preview.nvim/issues/600)).
- Sync scroll interpolated lines after the first element from the top of the
  page.
- Partial `g:mkdp_preview_options` keep the defaults of the keys they leave
  out.
- A port taken on IPv6 (`[::1]`) is skipped. Before, the preview could bind
  the same port on `127.0.0.1` and the browser, trying `localhost` as `::1`
  first, opened the other server.
- `:MarkdownPreview` and the other commands exist in the first buffer when a
  plugin manager loads the plugin on its filetype. Options set through
  `setup()` after the plugin has loaded (`filetypes`, `auto_start`,
  `command_for_global`, `combine_preview_auto_refresh`) take effect too.

#### Authors
- [@sammaji](https://github.com/sammaji)

## v0.1.1

#### Added
- The server binary is installed automatically. `:MarkdownPreview` downloads it
  when it is missing, or when it does not match the plugin version after an
  update, and opens the preview once the download has finished. A plugin
  manager build hook is no longer required; a `cargo build --release` binary in
  `target/release` is still used as is and never triggers a download
  ([#6](https://github.com/sammaji/markdown-preview.nvim/issues/6)).
- `:checkhealth mkdp` warns when the installed binary does not match the plugin
  version.

#### Changed
- lazy.nvim installs the binary on `:Lazy install` and refreshes it on
  `:Lazy update` with no configuration, through a `build.lua` in the
  repository. Other plugin managers keep using a build hook, now
  `mkdp#util#install_sync()`, which waits for the download to finish so the
  manager reports the real result.
- `app/install.sh` and `app/install.cmd` without a tag argument now install the
  release matching the plugin's `Cargo.toml` version instead of the newest
  release, so a bare run agrees with what the plugin expects.

#### Fixed
- `mkdp#util#install_sync()` no longer leaves the window's directory pointing at
  the plugin's `app/` directory.

#### Authors
- [@sammaji](https://github.com/sammaji)

## v0.1.0

The preview server is rewritten in Rust and the preview page is rebuilt on
Next.js 16. **Node.js is no longer needed to use the plugin.**

#### Breaking changes
- The server is a single self-contained binary. Install it with
  `mkdp#util#install()` (downloads a pre-built binary for macOS x64/arm64,
  Linux x64 or Windows x64) or build it with `cargo build --release`.
  Build hooks such as `build = "npm install"` or `cd app && yarn install` no
  longer work and must be replaced.
- Building from source needs Rust 1.86+ and Node.js 20.9+ with pnpm (or npx);
  `cargo build` builds the preview page automatically.
- Charts use Chart.js 4. Chart configs written for Chart.js 2 need to be
  migrated, e.g. `options.scales.xAxes` becomes `options.scales.x`.
- The preview page talks to the server over a WebSocket at `/ws` instead of
  socket.io.

#### Added
- Starting a preview no longer fails when `g:mkdp_port` is taken; the next free
  port is used instead.
- The theme toggle redraws diagrams in the new theme.
- The page header shows when the page is disconnected from the editor or the
  preview was stopped, and the page reconnects automatically.
- Reloading the preview page works.
- `:checkhealth mkdp` shows the server binary in use and its version.
- A GitHub Actions workflow builds and publishes release binaries for tags.
- `test/features.md`, a sample document that uses every feature.

#### Changed
- The preview page is rebuilt with Next.js 16, React 19 and TypeScript, with
  updated renderers: markdown-it 15, KaTeX 0.18, Mermaid 12, highlight.js 11 and
  Graphviz through `@viz-js/viz`.
- Mermaid, Chart.js, flowchart, sequence diagram and Graphviz libraries are only
  loaded when a document uses them, cutting the initial page download from about
  8 MB to 1.5 MB.
- Buffer refreshes fetch everything from the editor in a single request, and
  bursts of cursor movement are coalesced into one refresh.
- Files are served with correct content types.

#### Fixed
- Opening previews from several vim or neovim instances with the same `g:mkdp_port`
  showed an uncaught exception (`processTicksAndRejections`) instead of a
  preview.
- `g:mkdp_clients_active` stayed set after preview pages disconnected.
- HTML in diagram sources and image alt texts could break the page.

#### Removed
- The Node.js server, including the `node app/index.js` fallback, and the
  vendored copies of KaTeX, Mermaid, viz.js, flowchart.js, Raphaël and TweenLite.

#### Authors
- [@sammaji](https://github.com/sammaji)

## v0.0.10
- Initial release mirroring the [original repository](https://github.com/iamcco/markdown-preview.nvim).

#### Authors
- [@sammaji](https://github.com/sammaji)
