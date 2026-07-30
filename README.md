# Influencer BD · 脚本审核助手

基于 [Michael Sitarzewski](https://github.com/msitarzewski) 的开源项目 [agency-agents](https://github.com/msitarzewski/agency-agents) 的角色化思路，为海外红人 BD 场景打造的脚本审核与反馈邮件生成工具。

## ✨ 功能

- **项目 Brief 管理**：本地浏览器保存多个 campaign 的 brief，随时切换；支持 txt / md / docx / pdf 文件上传。
- **AI 脚本审核**：根据所选 brief，自动分析博主脚本的亮点、待优化点与具体建议；支持 txt / md / docx / pdf 文件上传。
- **中英文反馈邮件生成**：输入你和品牌方确认后的最终反馈，自动生成符合三明治反馈法、温柔清晰的中英文邮件。
- **后端代理**：内置 FastAPI / Vercel Serverless 代理，前端不再直接请求第三方 API，避免 CORS 问题，也更安全。

## 🔧 API 配置

点击右上角「⚙️ API 设置」，填写你自己的 OpenAI 兼容 API：

- **API Base URL**：例如 `https://api.sandboxcrew.ai/v1`
- **API Key**：你的 Key
- **模型名称**：例如 `gpt-4o`、`kimi-k2-7-code`

配置仅保存在浏览器 localStorage，不上传到服务器。后端只作为代理转发请求，不会在服务器端保存 Key（除非你在服务器环境变量中预设）。

## 🚀 本地启动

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

## ☁️ Vercel 部署（推荐，同域名代理，无 CORS）

1. 把代码推送到 GitHub 仓库。
2. 打开 [vercel.com](https://vercel.com)，导入该仓库。
3. 框架预设选 **Other**，Vercel 会自动识别 `vercel.json` 和 `api/ai.js`。
4. （可选）在 Vercel 后台 → Settings → Environment Variables 添加：
   - `API_BASE_URL` = `https://api.sandboxcrew.ai/v1`
   - `API_KEY` = `sk-...`
   - `API_MODEL` = `gpt-4o`
5. 部署完成后，访问 Vercel 分配的域名即可。

### 预设默认 API

如果在环境变量里预设了 `API_BASE_URL`、`API_KEY`、`API_MODEL`，团队成员打开网页无需填写 API 配置即可使用。

## ☁️ Render / 自有服务器部署

也支持 Render 或任意服务器部署 FastAPI 后端，详见 `render.yaml` 和 `api/main.py`。

## 📝 License

MIT
