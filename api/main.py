import os
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = ROOT


def load_env_api_config():
    """Load optional default API config from environment variables.

    These are meant for self-hosted / server deployments where the operator
    wants the backend to already know which upstream API to use.
    Browsers can still override via request body.
    """
    return {
        "url": os.environ.get("API_BASE_URL", "").rstrip("/"),
        "key": os.environ.get("API_KEY", ""),
        "model": os.environ.get("API_MODEL", ""),
    }


DEFAULT_CONFIG = load_env_api_config()
http_client: httpx.AsyncClient | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global http_client
    http_client = httpx.AsyncClient(timeout=120.0)
    yield
    await http_client.aclose()


app = FastAPI(title="Influencer BD Proxy", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/chat")
async def chat_proxy(request: Request):
    payload = await request.json()

    # Browser-supplied settings override environment defaults.
    settings = payload.get("settings", {})
    base_url = (settings.get("url") or DEFAULT_CONFIG["url"]).rstrip("/")
    api_key = settings.get("key") or DEFAULT_CONFIG["key"]
    model = settings.get("model") or DEFAULT_CONFIG["model"] or "gpt-4o"

    if not base_url:
        return JSONResponse({"error": "API Base URL is required"}, status_code=400)
    if not api_key:
        return JSONResponse({"error": "API Key is required"}, status_code=400)

    messages = payload.get("messages", [])
    temperature = payload.get("temperature", 0.7)

    upstream_url = f"{base_url}/chat/completions"
    upstream_payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "stream": False,
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    }

    try:
        resp = await http_client.post(upstream_url, json=upstream_payload, headers=headers)
        return JSONResponse(content=resp.json(), status_code=resp.status_code)
    except httpx.RequestError as exc:
        return JSONResponse({"error": f"Upstream request failed: {str(exc)}"}, status_code=502)


@app.get("/api/health")
async def health():
    return {"ok": True}


# Serve static files, but exclude api paths by mounting at a sub-path and
# using a catch-all route for the SPA fallback.
static = StaticFiles(directory=DIST, html=True)


@app.get("/{path:path}")
async def spa_catch_all(path: str, request: Request):
    if path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")

    file_path = os.path.join(DIST, path)
    if path and os.path.isfile(file_path):
        return FileResponse(file_path)

    return FileResponse(os.path.join(DIST, "index.html"))
