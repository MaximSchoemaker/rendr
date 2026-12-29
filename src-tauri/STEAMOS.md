# Tauri development on SteamOS

SteamOS has a read-only root filesystem, so the usual Linux Tauri prerequisites
(Rust plus the WebKitGTK/GTK/libsoup development packages) can't be installed
with `pacman`. Instead, the Rust toolchain and those libraries live in an Arch
[distrobox](https://distrobox.it/) container, and small wrapper scripts on the
host forward `cargo`, `rustc` and `rustup` into it.

Nothing in this repo is SteamOS-specific: the standard scripts work unchanged.

```bash
yarn tauri:dev
```

## How it works

- `yarn tauri:dev` runs on the host as usual. Vite (`beforeDevCommand`) uses the
  host's Node.
- When the Tauri CLI calls `cargo` or `rustc`, it finds the wrappers in
  `~/.local/bin`. They run the same command inside the `tauri` container.
- `cargo run` builds and starts the app inside the container, where WebKitGTK is
  installed. distrobox shares `$HOME`, the current directory and the display, so
  paths match and the window opens on the normal desktop.
- Everything lives under `/home`, so it survives SteamOS updates.

## One-time setup

### 1. Create the container and install the toolchain

```bash
distrobox create --name tauri --image docker.io/library/archlinux:latest
```

```bash
distrobox enter tauri -- sudo pacman -Syu --noconfirm --needed base-devel rustup webkit2gtk-4.1 gtk3 libsoup3 openssl librsvg libappindicator-gtk3 xdotool pkgconf
```

```bash
distrobox enter tauri -- rustup default stable
```

The toolchain is stored in `~/.rustup` and `~/.cargo`, which the container
shares with the host.

### 2. Install the wrappers

Save the script below as `~/.local/libexec/distrobox-rust`, make it executable,
and link it in under each tool's name (`~/.local/bin` must be on `PATH`):

```bash
chmod +x ~/.local/libexec/distrobox-rust
```

```bash
for t in cargo rustc rustup; do ln -sf ../libexec/distrobox-rust ~/.local/bin/$t; done
```

```sh
#!/bin/sh
# SteamOS: run Rust tools inside the "tauri" distrobox (Rust + WebKitGTK live there).
# Symlinked as ~/.local/bin/{cargo,rustc,rustup}; the link name picks the tool.
# See rendr/src-tauri/STEAMOS.md.
box=${RUST_DISTROBOX:-tauri}
tool=$(basename "$0")

# Inside a container ($HOME is shared, so these links are on PATH there too): use the real tool.
if [ -f /run/.containerenv ] || [ -n "$CONTAINER_ID" ]; then
  exec "/usr/bin/$tool" "$@"
fi

# Run the tool in its own process group inside the box and record that group's id,
# so Ctrl+C/kill on the host can be forwarded (podman exec without a tty doesn't).
dir=${XDG_CACHE_HOME:-$HOME/.cache}/distrobox-rust
mkdir -p "$dir"
pidfile=$(mktemp "$dir/pgid.XXXXXX")
trap 'rm -f "$pidfile"' EXIT

stop() {
  pgid=$(cat "$pidfile" 2>/dev/null)
  [ -n "$pgid" ] && distrobox enter "$box" -- kill "-$1" -- "-$pgid" 2>/dev/null
}
trap 'stop INT' INT
trap 'stop TERM' TERM
trap 'stop HUP' HUP

# Keep stdin for the background job (sh would give it /dev/null); Tauri may start us with stdin closed.
if (exec 3<&0) 2>/dev/null; then exec 3<&0; else exec 3</dev/null; fi
distrobox enter "$box" -- setsid -w sh -c 'echo $$ > "$1"; shift; exec "$@"' sh "$pidfile" "$tool" "$@" <&3 &
child=$!
# wait returns early when a trapped signal arrives; keep waiting until the child exits.
while :; do
  wait "$child"; status=$?
  kill -0 "$child" 2>/dev/null || break
done
rm -f "$pidfile"
exit "$status"
```

Check that it works (run this from `src-tauri`):

```bash
cargo metadata --no-deps --format-version 1 >/dev/null && echo ok
```

## Notes and troubleshooting

- **`failed to run 'cargo metadata' ... No such file or directory`**: `cargo`
  isn't on `PATH`. Install the wrappers (step 2) and open a new shell.
- **`"rustc" could not be found` followed by a Node crash (SIGABRT core dump)**:
  the Tauri CLI panics when `rustc` is missing. Make sure the `rustc` link exists
  as well as `cargo`.
- **Ctrl+C**: the wrapper forwards Ctrl+C/SIGTERM into the container, so stopping
  `yarn tauri:dev` also closes the app. If you ever end up with a stray app, run
  `pkill -f target/debug/app`.
- **Startup cost**: each wrapped call adds a fraction of a second while it enters
  the container.
- **Different container name**: set `RUST_DISTROBOX=<name>`.
- **Editor tooling** (rust-analyzer etc.): run it inside the container, or point
  it at the wrapped `cargo`/`rustc`.
- `Gtk-Message: Failed to load module "colorreload-gtk-module"` /
  `"window-decorations-gtk-module"` at startup is harmless: those are host KDE
  GTK modules that the container doesn't have.
- **Updating Rust**: `rustup update` (goes through the wrapper). Update the
  container's system packages with
  `distrobox enter tauri -- sudo pacman -Syu`.
- **Release builds** (`yarn tauri:build`) go through the same wrappers. The
  binaries link against the container's Arch libraries.
