# clipy-linux

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md)

A GNOME Shell 50 clipboard manager inspired by [Clipy for macOS](https://github.com/Clipy/Clipy). This independent implementation uses the GNOME top bar and has a Chinese interface. It is unaffiliated with the original project.

**Beta · v3.0.0-beta.1** — Use the main branch for stable v1.0.0.

Press / in the menu to search history, favorites and snippets. Enter selects the first result. Click ☆ to save a short text clip. Open 设置与常用片段 to manage groups and multiline snippets. Saving the same name in the same group overwrites the entry.

History holds 10–90 entries subject to size limits. PNG, JPEG and WebP images stay in memory (8 MiB each, 32 MiB total). Image handling is experimental. An earlier prototype crashed a headless test session. The replacement reader passed a PNG round trip, but has limited testing.

**Privacy** — Favorites and snippets are stored as plaintext in GSettings. Text history persistence is off by default. When enabled it writes plaintext to `$XDG_DATA_HOME/clipy-local/history.json` (normally `~/.local/share/clipy-local/history.json`). Disable it to delete that file before uninstalling. Clear favorites and delete saved snippets separately. Clearing history does not erase the system clipboard.

## Install

From the repository root, run the following as your desktop user on GNOME Shell 50. The build requires Bash, Python 3, zip and glib-compile-schemas. Installation also uses gnome-extensions. On Ubuntu, install missing build tools with `sudo apt install zip python3 libglib2.0-bin`.

```sh
./install.sh
```

This replaces the current user's copy of `clipy@local`. Save your work, sign out and back in, then run `gnome-extensions enable clipy@local` if the icon is missing. For a zip in `dist/` without installation, run `./install.sh --build`.

## Everyday use

| Action | Shortcut or control |
| --- | --- |
| Open history | Alt+V (Option+V) or the clipboard icon |
| Paste a recent entry | 1–9 in the menu |
| Paste the current clipboard | Ctrl+V, or left Command+V if swapped |
| Keep formatting | Turn off 默认粘贴纯文本 before copying |
| Pause capture and conversion | 暂停记录和转换 |

Plain-text mode replaces supported rich content **at copy time** for all apps. Automatic paste sends right Ctrl+V or Ctrl+Shift+V in recognized terminals. If the target changes focus or uses another shortcut, paste manually. Sensitive content detection is incomplete. Pause before copying secrets.

## Remove

Run `gnome-extensions uninstall clipy@local`. This does not erase saved settings.

## License

[GNU GPL v3.0 only](LICENSE) (GPL-3.0-only). No upstream Clipy code or artwork is bundled. The [upstream MIT license](https://github.com/Clipy/Clipy/blob/master/LICENSE) applies to the original macOS project.

## Try the beta

The `beta` branch adds search, favorites, snippets, image history and optional local storage. See [changes](CHANGELOG.md). To return to stable, turn off persistence in the beta first, then run `git switch main && ./install.sh` and sign out and back in. The stable version ignores beta settings.
