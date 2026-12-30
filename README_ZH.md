# Web2MM

将网页内容总结为交互式思维导图的浏览器扩展。 [English](README.md)

## 功能

- **智能提取**：自动去除广告、导航、侧边栏等噪音，提取纯净正文。也支持选中文本总结。
- **AI 总结**：调用大模型按层级结构总结，输出 Markdown 格式。
- **交互式思维导图**：实时渲染可缩放、可折叠、可拖拽的思维导图，支持亮色/暗色主题。
- **AI 平台** 默认使用 Cloudflare Workers AI，也可自带密钥选择硅基流动或 OpenRouter。
- **免费额度**：不填 API Key 也有免费额度可用，开箱即用。
- **智能缓存**：24 小时 AI 响应缓存，避免重复调用。
- **开源**：MITNC-1.0 许可证。数据处理方式见[隐私政策](docs/privacy.html)。

[发布与商店自动提交](docs/dev/publishing.md)

## 安装

### 从 Release 安装（推荐）

1. 从 [最新发布](https://github.com/zhenda-hub/web2mm/releases/latest) 下载对应浏览器的 `web2mm-*-chrome.zip` 或 `web2mm-*-edge.zip`
2. 解压文件
3. 打开 `chrome://extensions`（或 `edge://extensions`）
4. 开启右上角**开发者模式**
5. 点击**加载已解压的扩展程序**，选择解压后的目录

### 从源码构建

```bash
pnpm install
pnpm build
# 加载 .output/chrome-mv3/ 目录
```

## 使用

1. 打开任意文章或博客页面
2. 点击扩展图标，侧边栏打开
3. 点击**总结当前页面**（整页）或先选中文字再点击**总结选中文本**
4. AI 自动生成思维导图

免费模式无需注册。每个安装实例每天可成功生成 5 次，北京时间 08:00 重置。缓存命中不扣次数。全站另有容量限制。请求会将最多 12,000 个字符发送至 Cloudflare Workers AI。请勿提交敏感内容。

可选在**设置**中配置自己的 API Key 和模型，直接请求相应服务商。清空 Key 可恢复免费模式。

### AI 平台

| 平台 | 说明 | 推荐模型 |
|------|------|----------|
| Cloudflare Workers AI | 默认免费服务 | GLM-4.7-Flash |
| 硅基流动 | 国内平台，部分模型免费 | Qwen2.5-7B、DeepSeek-V3 |
| OpenRouter | 海外平台，200+ 模型 | GPT-4o Mini、Gemini Flash、Claude Haiku |

## 技术栈

| 组件 | 选择 | 说明 |
|------|------|------|
| 框架 | [WXT](https://wxt.dev/) | Vite 驱动的扩展开发框架 |
| 语言 | TypeScript | 全项目类型安全 |
| 内容提取 | @mozilla/readability | Firefox 阅读模式同款 |
| 思维导图 | markmap | Markdown → 思维导图 |
| AI 集成 | OpenAI 兼容 API | 双平台统一格式 |

## 项目结构

```
src/
├── entrypoints/
│   ├── background.ts          # Service Worker: 消息路由 + AI 调用
│   ├── content.ts             # Content Script: 页面内容提取
│   └── sidepanel/             # 侧边栏 UI
│       ├── index.html
│       ├── main.ts
│       └── style.css
└── lib/
    ├── ai/                    # AI 集成 (provider, prompt, platforms, models)
    ├── extract/               # 内容提取 (readability, selection)
    ├── markmap/               # 思维导图渲染
    └── storage/               # 设置持久化
```

## 开发

```bash
pnpm dev              # 开发模式（支持 HMR）
pnpm build            # 生产构建
pnpm build -b firefox # Firefox 构建
pnpm zip              # 打包发布
```

## 链接

- **产品主页**：https://zhenda-hub.github.io/web2mm/
- **隐私政策**：https://zhenda-hub.github.io/web2mm/privacy.html
- **问题反馈**：https://github.com/zhenda-hub/web2mm/issues

## 许可证

MITNC-1.0（MIT + NO CLAUDE）许可证，见 [LICENSE](LICENSE)。
