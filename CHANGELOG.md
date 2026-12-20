# Changelog / 更新记录

## v3.0.0-beta.1 · Pre-release / 预发布

- Search history, star short clips, and edit grouped snippets in preferences.
- Configure 10–90 entries and optional plaintext history storage. Images remain in memory.
- Experimental PNG, JPEG and WebP support. The image reader was replaced after a test-session crash. PNG round-trip tested.

增加搜索、收藏、分组片段和设置窗口。支持 10–90 条历史及可选的明文存储。图片仅在内存保存。图片读取接口已在测试会话崩溃后更换，已验证 PNG 读写。

Stages two and three ship together. There is no separate v2 release. 第二、三阶段合并交付，没有独立的 v2 版本。

## v1.0.0 · Stable / 稳定版

- Open the last 30 text clips with Alt+V and paste with 1–9. Duplicate entries move to the front.
- Strip supported rich formatting by default. Pause recording or clear the in-memory history.
- Use right Ctrl for automatic paste so swapping left Ctrl and Super remains supported.

按 Alt+V 查看最近 30 条文本，按 1–9 选取，重复内容自动置顶。默认移除支持的富文本格式，可暂停记录或清空内存历史。自动粘贴使用右 Ctrl，兼容左 Ctrl 和 Super 互换。
