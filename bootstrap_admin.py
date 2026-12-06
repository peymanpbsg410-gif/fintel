#!/usr/bin/env python3
"""Create the first Fintelmp administrator account without putting a password in a command."""

import argparse
import getpass
import json
import os
from pathlib import Path

from server import MIN_PASSWORD_LENGTH, _make_password_record

parser = argparse.ArgumentParser(description="Create the first Fintelmp administrator account.")
parser.add_argument(
    "--auth-file",
    default=os.environ.get("FINTELMP_AUTH_FILE", str(Path(__file__).resolve().parent / "data" / "auth.json")),
    help="Path to the private authentication file.",
)
args = parser.parse_args()
auth_file = Path(args.auth_file).expanduser()
if auth_file.exists():
    raise SystemExit("Authentication file already exists. Refusing to replace it.")
username = input("Administrator username (3-40 characters): ").strip()
if not 3 <= len(username) <= 40:
    raise SystemExit("Username must contain 3 to 40 characters.")
password = getpass.getpass(f"Password (at least {MIN_PASSWORD_LENGTH} characters): ")
if len(password) < MIN_PASSWORD_LENGTH or len(password) > 256:
    raise SystemExit(f"Password must contain {MIN_PASSWORD_LENGTH} to 256 characters.")
confirmation = getpass.getpass("Repeat password: ")
if password != confirmation:
    raise SystemExit("Passwords do not match.")
auth_file.parent.mkdir(parents=True, exist_ok=True)
record = _make_password_record(username, password, "admin")
temporary = auth_file.with_suffix(auth_file.suffix + ".tmp")
temporary.write_text(json.dumps({"users": [record]}, ensure_ascii=False, indent=2), encoding="utf-8")
os.replace(temporary, auth_file)
try:
    auth_file.chmod(0o600)
except OSError:
    pass
print(f"Administrator account created. Private auth file: {auth_file}")
