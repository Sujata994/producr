---
name: test-producr-mobile
description: Test Producr's native iOS and Android app with the agent-device CLI. Use for mobile verification, native-client builds, Metro launch, and mobile pairing against isolated development state.
---

# Test T3 Mobile

## Open the device

Check that the `agent-device` CLI is on your PATH (`agent-device --version`) and run
`agent-device help` for the workflow of the installed version. Run `agent-device devices`
to pick a booted simulator or emulator. Store the executable in `agent_device_command`, and
the flags that pin this device and a session of your own (such as `--platform ios --udid <id>
--session <name>`) in the Bash array `agent_device_target_args`. Use both on every operation.
Inspect the screen with its `screenshot` command.

On a cache miss, `mobile:install` can start a Blacksmith CI build or spend several minutes
building locally. Run `vp run mobile:install <ios|android> --prepare` first. Use the same app
and ABI for preparation and installation. Add `--abi arm64-v8a` for ARM Android.

If the CLI or the device is unavailable, report the blocker and stop verification. Do not
install or switch to another automation system.

## Use an isolated backend

Reuse this task's healthy backend if it uses the checkout's isolated `.t3` home.
Otherwise run `vp run dev --home-dir .t3` from the repo root and keep its terminal
session. Read the backend port from the output. Use `.t3` for `<base-dir>` below.
Never run against `~/.t3/userdata`. The Browser panel is optional.

Test with meaningful project and thread data. Read the shared
[SQLite fixture reference](../test-producr-app/references/sqlite-fixtures.md) only
when inspecting or seeding SQLite. Stop the test server before fixture writes.

## Install the client

From the checkout being tested on the selected device host, run:

```bash
vp run mobile:install <ios|android> <device-id>
```

Install before starting the bundler unless the user prohibits installation.
For a local Android emulator, use the running serial (e.g. `emulator-5554`). Omit the device ID only with one booted device.
The installer reuses a matching build. On failure, follow its recovery instructions.

For a remote session, replace the device ID with `--session <s> --config <file>`
and run from the directory where you opened the session. Omitting the config can produce a
misleading version error.
Pass `--metro <url>` to open an existing server for this checkout.

## Launch and pair

Both the bundler and backend must be reachable. For a backend on the device host,
use `http://127.0.0.1:<server-port>` on iOS or `http://10.0.2.2:<server-port>`
on Android emulators. Otherwise use the device-reachable origin. Keep pairing
credentials out of captures and replies.

### Expo (`apps/mobile`)

Run `vp run dev:client` in `apps/mobile` or reuse this checkout's Metro. Open its printed URL
with `open com.t3tools.t3code.dev <url>` and all target arguments.
Append `&disableAutoLaunch=1&disableFab=1` if developer chrome obscures the UI.

From the repo root, pass the executable and target arguments to the
Expo pairing helper. It creates a fresh credential and opens Producr Dev.

```bash
.agents/skills/test-producr-mobile/scripts/pair-client.sh \
  <server-port> <base-dir> <device-reachable-backend-origin> \
  "$agent_device_command" "${agent_device_target_args[@]}"
```

## Verify

Confirm the intended projects appear, exercise the affected flow, and capture
evidence. Actually inspect the screenshots as a user using
the feature—check layout, visual hierarchy, touch ergonomics, and flow—and
iterate on anything that feels off until you are satisfied before handing back.
Retain the app and environment while iterating. At teardown, remove
the disposable connection, close the agent-device session,
and stop only your backend and Metro processes.

## Accessibility audit

For mobile UI changes, run the local `mobile:audit` CLI on the touched screens
with the session's agent-device command:

```bash
vp run mobile:audit capture --platform <ios|android> --screen <name> \
  --out /tmp/mobile-audit/after --agent-device "$agent_device_command" \
  -- "${agent_device_target_args[@]}"

# Compare against a base capture (exits non-zero on regressions):
vp run mobile:audit compare --before /tmp/mobile-audit/before \
  --after /tmp/mobile-audit/after --out /tmp/mobile-audit/diff \
  --fail-on-regression

# Or annotate a single capture when there is no baseline:
vp run mobile:audit report --dir /tmp/mobile-audit/after \
  --out /tmp/mobile-audit/report
```

Attach the generated `report.md` summary and annotated PNG(s) to your response
to the user (embedded by absolute file path) and to the PR description (uploaded
via `ghdrop` or forge assets; never commit generated audit artifacts).
