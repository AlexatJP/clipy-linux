# clipy-linux

[English](README.md) · [更新记录](CHANGELOG.md)

适用于 GNOME Shell 50 的中文剪贴板管理器。交互灵感来自 [macOS 版 Clipy](https://github.com/Clipy/Clipy)。本项目独立实现，与原项目没有官方关联。

**测试版 v3.0.0-beta.1**，稳定版 v1.0.0 位于 main 分支。

打开菜单后按 / 搜索历史、收藏和片段，回车选择首项。点击 ☆ 收藏短文本。进入「设置与常用片段」管理分组和多行片段，同一组内同名保存会覆盖已有内容。

历史上限可设为 10–90 条，同时受容量限制。PNG、JPEG 和 WebP 图片仅在内存保存，单张最多 8 MiB，合计最多 32 MiB。图片功能仍在测试中。早期原型曾导致独立测试桌面崩溃，更换读取接口后通过了 PNG 读写测试，覆盖范围有限。

**隐私**　收藏和片段以明文保存在 GSettings 中。普通文本历史默认不写盘。启用持久化后，明文历史写入 `$XDG_DATA_HOME/clipy-local/history.json`，默认位于 `~/.local/share/clipy-local/history.json`。卸载前关闭持久化即可删除该文件。收藏和片段需单独清理。清空历史不会清除系统剪贴板。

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
