# Influencer BD · 脚本审核助手

基于 [Michael Sitarzewski](https://github.com/msitarzewski) 的开源项目 [agency-agents](https://github.com/msitarzewski/agency-agents) 的角色化思路，为海外红人 BD 场景打造的脚本审核与反馈邮件生成工具。

## ✨ 功能

- **项目 Brief 管理**：本地浏览器保存多个 campaign 的 brief，随时切换。
- **AI 脚本审核**：根据所选 brief，自动分析博主脚本的亮点、待优化点与具体建议。
- **中英文反馈邮件生成**：输入你和品牌方确认后的最终反馈，自动生成符合三明治反馈法、温柔清晰的中英文邮件。
- **后端代理**：内置 FastAPI 代理，前端不再直接请求第三方 API，避免 CORS 问题，也更安全。

## 🔧 API 配置

点击右上角「⚙️ API 设置」，填写你自己的 OpenAI 兼容 API：

- **API Base URL**：例如 `https://api.sandboxcrew.ai/v1`
- **API Key**：你的 Key
- **模型名称**：例如 `gpt-4o`、`kimi-k2-7-code`

配置仅保存在浏览器 localStorage，不上传到服务器。后端只作为代理转发请求，不会在服务器端保存 Key（除非你在服务器环境变量中预设）。

## 🚀 本地启动（推荐）

```bash
cd influencer-bd-tool
python start.py
```

`start.py` 会自动创建虚拟环境、安装依赖并启动服务。

浏览器打开 http://localhost:8088

### 手动启动

```bash
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m uvicorn api.main:app --host 0.0.0.0 --port 8080 --reload
```

## 🌐 部署到服务器

如果你把服务部署到自有服务器，可以通过环境变量预设默认 API：

```bash
export API_BASE_URL=https://api.sandboxcrew.ai/v1
export API_KEY=sk-...
export API_MODEL=gpt-4o
python start.py
```

这样团队成员无需在浏览器里填写 API 配置即可使用。

## 📦 GitHub Pages 部署

> 注意：GitHub Pages 只支持纯静态站点，无法运行后端代理。如果部署到 Pages，需要你的 API 支持 CORS，前端会回退到直接调用 API。

1. 在 GitHub 新建仓库，把本目录推上去。
2. 进入仓库 Settings → Pages → Source 选择 GitHub Actions。
3. 仓库已包含 `.github/workflows/deploy.yml`，会自动部署到 Pages。

## 📝 License

MIT
