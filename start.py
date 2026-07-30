#!/usr/bin/env python3
"""One-click launcher: installs deps into a local venv and starts the server."""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
VENV = os.path.join(ROOT, ".venv")
PYTHON = os.path.join(VENV, "Scripts", "python.exe") if sys.platform == "win32" else os.path.join(VENV, "bin", "python")


def run(cmd, **kwargs):
    print(">>>", " ".join(cmd))
    subprocess.run(cmd, check=True, **kwargs)


def ensure_venv():
    if not os.path.exists(PYTHON):
        run([sys.executable, "-m", "venv", VENV])
    run([PYTHON, "-m", "pip", "install", "-q", "--upgrade", "pip"])
    run([PYTHON, "-m", "pip", "install", "-q", "-r", os.path.join(ROOT, "requirements.txt")])


if __name__ == "__main__":
    ensure_venv()
    sys.path.insert(0, os.path.join(ROOT, "api"))
    os.environ.setdefault("PYTHONPATH", os.path.join(ROOT, "api"))
    port = os.environ.get("PORT", "8088")
    run([PYTHON, "-m", "uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", port, "--reload"], cwd=ROOT)
