# Web2MM 发布

推送到 `main` 时，若 package.json 的版本高于最新正式版，工作流会自动创建版本标签并发布，然后向已配置的商店提交审核。相同或更低版本会跳过，不会覆盖已有安装包。也可以推送与 package.json 一致的版本标签触发 [Release](https://github.com/zhenda-hub/web2mm/actions/workflows/release.yml)。流程运行类型检查、商店模拟测试，并检查 ZIP 内的版本和文件。Chrome 和 Edge 使用同一份 Manifest V3 构建，两个附件的 SHA-256 应相同。

## 首次配置

1. 在 [Chrome 开发者后台](https://chrome.google.com/webstore/devconsole/) 和 [Microsoft Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview) 确认条目归属、扩展 ID、隐私披露和商店材料。已有条目沿用原 ID。新条目先按官方流程完成首次上传和上架。启用自动更新前确认商店披露涵盖网页正文、随机安装标识和 Cloudflare Workers AI。
2. 在 [Actions Secrets](https://github.com/zhenda-hub/web2mm/settings/secrets/actions) 逐个填写以下仓库密钥。不要把值写入仓库、日志或 Issue。
   - [Chrome Web Store API v2](https://developer.chrome.com/docs/webstore/using-api/) 需要 CHROME_PUBLISHER_ID、CHROME_EXTENSION_ID、CHROME_CLIENT_ID、CHROME_CLIENT_SECRET 和 CHROME_REFRESH_TOKEN。授权范围为 https://www.googleapis.com/auth/chromewebstore 。
   - [Edge 更新 API v1.1](https://learn.microsoft.com/microsoft-edge/extensions/update/api/using-addons-api) 需要 EDGE_PRODUCT_ID、EDGE_CLIENT_ID 和 EDGE_API_KEY。产品 ID 取自 Partner Center，不能直接使用商店网址中的扩展 ID。按后台到期时间轮换凭据。
3. 标签发布后查看两个 stores 任务。密钥缺失时，自动流程会在摘要中明确标记跳过。提交成功后仍需等待商店审核。

## 补交已有版本

在 Release 工作流的 Run workflow 中选择 main，输入已发布的标签并指定 chrome、edge 或 both。若商店要求先补全隐私字段，选择 edge-draft 仅上传草稿，再到 Partner Center 完成披露。流程只下载并校验对应附件，缺少凭据时会报错。重试前先检查开发者后台是否已在审核，避免重复提交。用 `node --test tests/stores.test.mjs` 在本地运行模拟测试，无需密钥。
