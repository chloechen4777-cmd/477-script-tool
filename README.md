# Influencer BD · 脚本审核助手

基于 [Michael Sitarzewski](https://github.com/msitarzewski) 的开源项目 [agency-agents](https://github.com/msitarzewski/agency-agents) 的角色化思路，为海外红人 BD 场景打造的脚本审核与反馈邮件生成工具。

## ✨ 功能

- **项目 Brief 管理**：本地保存多个 campaign 的 brief，随时切换。
- **AI 脚本审核**：根据所选 brief，自动分析博主脚本的亮点、待优化点与具体建议。
- **中英文反馈邮件生成**：输入你和品牌方确认后的最终反馈，自动生成符合三明治反馈法、温柔清晰的中英文邮件。

## 🔧 API 配置

点击右上角「⚙️ API 设置」，填写你自己的 OpenAI 兼容 API：

- **API Base URL**：例如 `https://api.sandboxcrew.ai/v1`
- **API Key**：你的 Key
- **模型名称**：例如 `gpt-4o`、`kimi-k2-7-code`

配置仅保存在浏览器 localStorage，不上传到任何服务器。

## 🚀 本地使用

```bash
# 进入目录
cd influencer-bd-tool

# 用任意静态服务器启动，例如 Python
python -m http.server 8080

# 浏览器打开 http://localhost:8080
```

## 🌐 GitHub Pages 部署

1. 在 GitHub 新建仓库，把本目录推上去。
2. 进入仓库 Settings → Pages → Source 选择 GitHub Actions。
3. 仓库已包含 `.github/workflows/deploy.yml`，会自动部署到 Pages。

## 📝 License

MIT
