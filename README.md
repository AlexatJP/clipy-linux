# clipy-linux

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md)

A GNOME Shell 50 clipboard manager inspired by [Clipy for macOS](https://github.com/Clipy/Clipy). This independent implementation uses the GNOME top bar and has a Chinese interface. It is unaffiliated with the original project.

**Stable · v1.0.0** — Keep 30 recent text clips in memory. History is lost when the extension stops.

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
