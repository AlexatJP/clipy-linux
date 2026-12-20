# clipy-linux

[English](README.md) · [更新记录](CHANGELOG.md)

适用于 GNOME Shell 50 的中文剪贴板管理器。交互灵感来自 [macOS 版 Clipy](https://github.com/Clipy/Clipy)。本项目独立实现，与原项目没有官方关联。

**稳定版 v1.0.0** 在内存中保存最近 30 条文本。扩展停止运行后历史会清空。

## 安装

在 GNOME Shell 50 桌面下进入仓库根目录。构建需要 Bash、Python 3、zip 和 glib-compile-schemas，安装还需要 gnome-extensions。Ubuntu 可用 `sudo apt install zip python3 libglib2.0-bin` 补齐构建工具。

```sh
./install.sh
```

请以普通桌面用户运行。脚本会替换当前用户的同名扩展 `clipy@local`。保存工作，注销后重新登录。如果顶栏没有出现图标，运行 `gnome-extensions enable clipy@local`。只想生成安装包时运行 `./install.sh --build`，产物在 `dist/`。

## 日常操作

| 操作 | 方法 |
| --- | --- |
| 打开历史 | Alt+V（Option+V）或点击顶栏图标 |
| 选择最近记录 | 打开菜单后按 1–9 |
| 粘贴当前内容 | Ctrl+V，交换按键后用左 Command+V |
| 保留原格式 | 复制前关闭「默认粘贴纯文本」 |
| 暂停捕获 | 打开「暂停记录和转换」 |

纯文本模式在**复制时**替换支持的富文本，影响所有应用。自动粘贴使用右 Ctrl+V，在识别出的终端中使用 Ctrl+Shift+V。焦点变化或应用使用自定义快捷键时可能需要手动粘贴。敏感内容识别并不完整，复制密码前请暂停记录。

## 卸载

运行 `gnome-extensions uninstall clipy@local`。已保存的设置会保留。

## 许可

采用 [GNU GPL v3.0](LICENSE)（GPL-3.0-only）。本项目未打包原版 Clipy 的代码或图标。[上游 MIT 许可](https://github.com/Clipy/Clipy/blob/master/LICENSE)适用于原 macOS 项目。

## 体验测试版

`beta` 分支增加搜索、收藏、常用片段、图片历史及可选的本地持久化。详见[更新记录](CHANGELOG.md)。回退前先在测试版关闭持久化，再运行 `git switch main && ./install.sh`，注销后重新登录。稳定版忽略测试版设置。
