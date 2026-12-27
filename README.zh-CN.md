# 16Vibes

**16 种人格，0 道问题。**

16Vibes 计划通过本地的 Claude Code 和 Codex 会话记录，帮你发现自己的 AI 编程习惯，生成一份人格报告和一张可以分享的吐槽卡。

![建筑师、掌柜、捉虫大师和氛围法师](docs/design/classic-lineup.png)

## 项目状态

首版[离线适配器](docs/architecture/adapter-validation.md)已使用合成会话测试，[本地命令行原型](docs/algorithm/report-validation.md)可以为内置合成案例评分。当前格式无法确认输入者身份，所选会话只展示覆盖情况和证据缺口。尚无可安装版本。[首页](docs/design/homepage-en.png)和[分享卡片](docs/design/roast-zh.png)中的命令、网址与数据仅供演示。

在已缓存依赖的本地仓库中试跑合成报告。

```sh
pnpm install --offline --frozen-lockfile --ignore-scripts
pnpm build
node dist/src/cli.js demo complete --lang zh-CN
```

## 使用体验

- 看看你习惯怎样起步、由谁拍板、会说明多少需求细节，以及何时验收工作。每一项结果都附有判断依据。
- 默认分析最近 90 天，包括今天截至分析时刻的记录和此前 89 个自然日。默认使用系统时区，时间段和时区都可自选。
- 报告会标明实际覆盖范围，区分倾向平衡与证据不足。
- 无需模型 API Key 即可在本地生成完整人格、部分人格或探索阶段报告。分享卡片可在导出前预览。
- 可选的 AI 解读会先展示待发送的摘要。用户同意后，由其配置的模型服务处理，可能消耗使用额度。

结果仅供娱乐，用于描述编程习惯，不具有临床意义。

浏览 [16 种人格图鉴](docs/algorithm/profiles.md)，或对照[评分规范](docs/algorithm/scoring.md)复算[虚构案例](docs/algorithm/cases.md)。

## 安全参与

参与测试和反馈时，请使用虚构数据，避免提交真实对话、账号凭据或个人报告。

[English](README.md) · [项目文档](docs/README.md)
