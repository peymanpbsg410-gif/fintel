"""Entry point for Liara's Python platform."""

import os
import runpy
from pathlib import Path

os.environ.setdefault("FINTELMP_HOST", "0.0.0.0")
os.environ.setdefault("FINTELMP_PORT", os.environ.get("PORT", "5000"))

runpy.run_path(str(Path(__file__).with_name("server.py")), run_name="__main__")