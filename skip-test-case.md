# Skipped test cases

Tests that `./test.sh` does not run, or runs expecting them to fail, and why.
Keep this file in sync when you add or remove a `test.skip`, `test.fail`,
`test.fails` or `#[ignore]`.

A skipped test checks nothing, so every skip here needs a reason that makes the
test meaningless in that situation, and the feature has to be covered some
other way (another test, or the manual checks in
[Testing](docs/content/docs/contributing/testing.mdx#manual-checks)).

## Skipped: the feature does not exist there

The e2e suite runs each browser test once with Neovim (`nvim` project) and once
with Vim (`vim` project). These tests only exist for one of them.

| Test | Skipped for | Why |
| --- | --- | --- |
| `e2e/tests/install.spec.ts` › build.lua (lazy.nvim build hook) › installs the binary | Vim | lazy.nvim and `build.lua` are Neovim only. |
| `e2e/tests/install.spec.ts` › build.lua (lazy.nvim build hook) › fails loudly when the download fails | Vim | Same. |
| `e2e/tests/lifecycle.spec.ts` › :checkhealth › reports the server binary | Vim | `:checkhealth` is Neovim only; `autoload/health/mkdp.vim` uses `vim.health`. |
| `e2e/tests/options.spec.ts` › require('markdown-preview').setup() › sets the options, hooks included | Vim | Lua configuration is Neovim only. |
| `e2e/tests/options.spec.ts` › require('markdown-preview').setup() › warns about unknown and mistyped options | Vim | Same. |

## Skipped: depends on the machine

| Test | Skipped on | Why | Covered instead by |
| --- | --- | --- | --- |
| `e2e/tests/options.spec.ts` › opening the browser › a missing browser is reported in the editor | macOS | The server runs `open -a <browser>`, and `open` itself reports a missing app, so the server never sees an error to report. | Runs on Linux (CI `ubuntu-latest`). |
| `e2e/tests/options.spec.ts` › g:mkdp_open_to_the_world › listens on the network / listens on localhost only | machines with no non-loopback IPv4 address | The test connects through the machine's network address, which a machine without a network does not have. | Nothing; run on a machine with a network. The Rust test `bind_is_local_unless_open_to_the_world` checks the bind address. |
| `e2e/tests/options.spec.ts` › opening the browser › uses the system opener by default | Windows | The server runs `cmd.exe /c start`, which cannot be replaced with a fake on the `PATH`. | Manual check on Windows. |
| `e2e/tests/options.spec.ts` › opening the browser › g:mkdp_browser names the browser | Windows | Same. | Manual check on Windows. |
| `e2e/tests/install.spec.ts` (whole file) | Windows | Windows installs with `app/install.cmd` through PowerShell, which these tests do not fake. | Manual check on Windows. `distribution.spec.ts` checks that `install.cmd` downloads the released Windows asset. |
| `e2e/tests/distribution.spec.ts` › install.sh (whole group) | Windows | `install.sh` is only used on Linux and macOS. | Runs on Linux and macOS. |
| `e2e/tests/distribution.spec.ts` › release assets › mkdp#util#get_platform() names the asset for the machine | macOS, Windows | It fakes `uname`, which the plugin only asks on Linux and FreeBSD; macOS and Windows are detected by the editor. | Runs on Linux (CI `ubuntu-latest`). |

The e2e suite has not been run on Windows at all yet, so treat Windows as
untested.

## Known bugs: run, and expected to fail

These tests assert the correct behaviour and fail today because of a bug. They
are marked so the suite stays green; once the bug is fixed the test passes, the
runner reports "expected to fail, but passed", and the mark (and the row here)
should be removed.

None today.

No server test is ignored today. Rust has no expected-failure mark, so a
server test for a known bug is marked `#[ignore = "known bug: ..."]` and listed
here; run those with `cargo test -- --include-ignored`.
