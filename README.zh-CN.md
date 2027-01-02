<p align="center">
  <a href="https://16vibes.com/zh/">
    <img src="site/media/samples/zh-CN-social.png" alt="16Vibes：和 AI 写代码，你是哪一派？四位 AI 编程角色" width="860">
  </a>
</p>

<h1 align="center">16Vibes</h1>

<p align="center"><strong>16 种风格，0 道问题。</strong></p>
<p align="center">把 MBTI 的趣味带进 AI 编程，不用填问卷。<br>从你选择的 Codex 和 Claude Code 会话中，发现自己的 AI 协作风格。</p>

<p align="center">
  <a href="https://16vibes.com/zh/"><strong>官方网站</strong></a> ·
  <a href="https://16vibes.com/zh/#demo"><strong>查看示例</strong></a> ·
  <a href="https://github.com/xiongbw/16vibes"><strong>⭐ Star</strong></a> ·
  <a href="https://www.npmjs.com/package/16vibes">npm</a> ·
  <a href="README.md">English</a> ·
  <a href="docs/README.md">项目文档</a>
</p>

<p align="center"><strong>本地优先 · 无需账户 · 无需模型 API Key · 不上传会话</strong></p>

## 快速开始

安装 Node.js 22.20.0 或更高版本后，在终端运行 [npm 发行版](https://www.npmjs.com/package/16vibes)：

```sh
npx 16vibes
```

选择本地会话、确认分析，就能得到风格报告。Claude Code 目前为实验性支持。

## 你的 AI 编程风格会是什么样？

<table>
  <tr>
    <td align="center" width="56%">
      <a href="site/media/samples/zh-CN-card.png"><img src="site/media/samples/zh-CN-card.png" width="350" alt="LFET 乐团指挥示例分享卡"></a><br>
      <strong>一个角色，一句专属玩笑。</strong><br>四个维度均确定后，即可保存分享卡。
    </td>
    <td align="center" width="44%">
      <a href="site/media/samples/zh-CN-report.png"><img src="site/media/samples/zh-CN-report.png" width="215" alt="16Vibes 协作风格报告合成示例"></a><br>
      <strong>看得见判断依据。</strong><br>查看票数、会话覆盖情况与协作建议。
    </td>
  </tr>
</table>

上图的 LFET 乐团指挥使用合成数据生成，并非真实用户报告。[逛逛交互式角色图鉴](https://16vibes.com/zh/#characters)。

<details>
<summary>认识全部 16 个角色</summary>

<table>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/sfed.webp" height="112" alt="极简策划师"><br><strong>极简策划师</strong><br><code>SFED</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfet.webp" height="112" alt="闪电指挥官"><br><strong>闪电指挥官</strong><br><code>SFET</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfvd.webp" height="112" alt="闪小说家"><br><strong>闪小说家</strong><br><code>SFVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/sfvt.webp" height="112" alt="快剪师"><br><strong>快剪师</strong><br><code>SFVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/sbed.webp" height="112" alt="明信片诗人"><br><strong>明信片诗人</strong><br><code>SBED</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbet.webp" height="112" alt="口袋机械师"><br><strong>口袋机械师</strong><br><code>SBET</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbvd.webp" height="112" alt="反转编剧"><br><strong>反转编剧</strong><br><code>SBVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/sbvt.webp" height="112" alt="火花制造师"><br><strong>火花制造师</strong><br><code>SBVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/lfed.webp" height="112" alt="开篇旁白"><br><strong>开篇旁白</strong><br><code>LFED</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfet.webp" height="112" alt="乐团指挥"><br><strong>乐团指挥</strong><br><code>LFET</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfvd.webp" height="112" alt="爵士独奏家"><br><strong>爵士独奏家</strong><br><code>LFVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/lfvt.webp" height="112" alt="录音棚混音师"><br><strong>录音棚混音师</strong><br><code>LFVT</code></td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="site/media/art/lbed.webp" height="112" alt="连载小说家"><br><strong>连载小说家</strong><br><code>LBED</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbet.webp" height="112" alt="钟表匠"><br><strong>钟表匠</strong><br><code>LBET</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbvd.webp" height="112" alt="即兴说书人"><br><strong>即兴说书人</strong><br><code>LBVD</code></td>
    <td align="center" width="25%"><img src="site/media/art/lbvt.webp" height="112" alt="片场总导演"><br><strong>片场总导演</strong><br><code>LBVT</code></td>
  </tr>
</table>

</details>

## 分析原理

16Vibes 从所选、核验通过的会话中分析四个维度：

| 维度 | 描述 |
| --- | --- |
| 会话篇幅（S / L） | 一段会话中通常有多少次输入 |
| 信息分布（F / B） | 更多细节来自开场还是后续输入 |
| 表达节奏（E / V） | 后续输入长度相对稳定还是变化较大 |
| 工具参与（D / T） | 记录中未观察到工具调用，还是出现频繁的工具调用 |

结果由可解释的规则计算，仅描述所选会话，不是科学性格测试。四个维度都确定后，才会生成正式角色。

会话解析和评分均在本机完成，安装后可离线使用。官网仅展示示例，不读取你的会话历史。

## 如何使用本地应用

如果提示安装 `16vibes`，确认后继续。使用期间保持终端开启。浏览器没有自动打开时，可在本机打开终端显示的专用链接，请勿转发。下次打开时再运行同一条命令即可。

1. 点击「查看协作风格」，选择 Codex、Claude Code（实验性支持）或两者。此时只检查文件名和元数据。找不到会话时，可在对应工具下点击「添加本地文件」。
2. 展开分组核对文件和勾选状态。默认统计最近 90 天。选择「自定义」后，在日历上依次选择起止日期。「全部日期」不限制起始日期。
3. 点击「生成风格报告」，授权一次本地分析。程序会完整扫描勾选的文件，只统计所选时段内的合格记录。原文件保持不变，结果仅保留在内存中。
4. 生成正式角色后，展开「预览分享卡」，点击「保存 PNG」。图片包含角色、代号和预写的玩笑，不含会话明细。

点击「返回首页」会清空选择和报告。在终端按 **Ctrl+C** 可立即停止本地服务。连续 90 秒未收到浏览器心跳，或闲置 30 分钟，服务也会自动停止。

## 常见问题

- **目录太深？** Windows 在选择器地址栏粘贴路径，Mac 在选择窗口按 **⌘⇧G**。也可以展开「在启动终端粘贴路径」，选择文件或文件夹，再到终端粘贴绝对路径。

- **没有结果？** 展开「查看文件去向」。不支持的记录或无法核实的版本关系可能导致整组会话被排除。如果记录在时段外，可点击「调整文件或日期」。每次重试都需要重新确认。
- **文件太多？** 每次最多选择 256 个文件，合计不超过 1 GiB。缩短日期范围不会减少扫描量。额外核验仍可能超出[处理上限](docs/algorithm/report-validation.md#coverage-capacity)。
- **页面断开了？** 在原标签页刷新有机会恢复进度，不会自动重新分析。服务仍在运行时，可重新打开终端中的完整专用链接。服务已停止时，重新运行 `npx 16vibes`。从源码启动的用户可在项目目录执行 `pnpm start`。继续前请核对选择。

## 如何理解结果

[协作风格报告](docs/algorithm/record-style.md)按会话统计输入条数、首条与后续输入的相对长度、后续输入的长短变化和工具参与情况。四个维度都确定后才能生成正式角色和分享卡。仅有一个维度未定，且明确票充足、票数接近、工具间没有方向冲突时，报告会并列展示两个候选角色。问号表示该维度暂时无法判定，可展开「查看判断依据」核对票数。

结果仅供娱乐，只描述所选记录。自动化输入、粘贴内容和工具设置都会影响结果。记录无法确认输入者身份。

## 从源码运行

首次运行需安装 Node.js 22.20.0 和 pnpm 11.22.0。已缓存依赖时可在安装命令中加上 `--offline`。

```sh
git clone https://github.com/xiongbw/16vibes
cd 16vibes
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

**再次打开**时在项目目录执行 `pnpm start` 即可。保持终端开启。浏览器没有自动打开时，可在本机打开终端显示的专用链接，请勿转发。更新源码后先重新执行 `pnpm build`。

## 一起共创 16Vibes

如果你喜欢这个项目，一个 Star 就是对我很大的鼓励，也会激励我继续做下去。⭐

[给项目点 Star](https://github.com/xiongbw/16vibes) · [提交想法或问题](https://github.com/xiongbw/16vibes/issues) · [参与贡献](CONTRIBUTING.md)

欢迎分享自己生成的角色卡。Claude Code 仍为实验性支持，欢迎使用虚构样例反馈兼容性问题。

## 安全参与

请使用虚构数据。反馈时请勿发送会话文件、截图、正文、路径、启动链接、凭据或个人报告。

## 许可与分享

原创代码和文档采用 [MIT 许可](LICENSE)。角色插画、标志和示例图片适用[素材与品牌使用说明](ASSETS.md#简体中文)。自己生成的卡片可以直接转发、裁剪、翻译，也可以放进有赞助的视频，无需另行申请或额外署名。

欢迎创作并免费分享非商业同人图和表情包，请注明「角色来自 16Vibes」并标明是同人作品。

[第三方声明](THIRD_PARTY_NOTICES.md) · [官网源码](site/README.md) · [参与贡献](CONTRIBUTING.md)
