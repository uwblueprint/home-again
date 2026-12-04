#!/usr/bin/env python3
"""Push invite + recovery email templates to a Supabase project.

Reads HTML from supabase/templates/ and PATCHes the project's auth config
through the Management API (mailer_templates_*_content / mailer_subjects_*).

Requires a personal access token from:
https://supabase.com/dashboard/account/tokens
(with auth_config_write / project admin access to the target project).

Environment (process env; scripts/.env is convenient):

    SUPABASE_ACCESS_TOKEN   Management API access token (required)
    SUPABASE_PROJECT_REF    Project ref, e.g. abcdxyz for hafb-dev (required)

Optional:

    EMAIL_ASSET_BASE_URL    Absolute origin for /email/hafb-logo.png. When set,
                            replaces {{ .SiteURL }} only in <img src="..."> so
                            logos still load if Site URL is not the app host.

Example:

    (
      set -a
      . ./scripts/.env || exit 1
      set +a
      python3 scripts/push_email_templates.py
    )
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

REPO_ROOT = Path(__file__).resolve().parents[1]
TEMPLATES_DIR = REPO_ROOT / "supabase" / "templates"

INVITE_SUBJECT = "You're invited to Home Again Furniture Bank"
RECOVERY_SUBJECT = "Password reset request — Home Again Furniture Bank"

MANAGEMENT_API = "https://api.supabase.com/v1"


class PushError(Exception):
    """A failure that can be reported without a Python traceback."""


def read_template(name: str) -> str:
    path = TEMPLATES_DIR / name
    if not path.is_file():
        raise PushError(f"Missing template file: {path}")
    html = path.read_text(encoding="utf-8")
    if not html.strip():
        raise PushError(f"Template is empty: {path}")
    return html


# Templates use localhost for browser preview; rewrite before pushing to Supabase.
_LOCAL_ASSET_BASE = "http://localhost:3000"


def prepare_template_html(html: str, asset_base: str | None) -> str:
    """Turn local preview asset URLs into {{ .SiteURL }} (or a custom base)."""
    base = (asset_base or "{{ .SiteURL }}").rstrip("/")
    return html.replace(f"{_LOCAL_ASSET_BASE}/email/", f"{base}/email/")


def patch_auth_config(project_ref: str, token: str, body: dict) -> dict:
    url = f"{MANAGEMENT_API}/projects/{project_ref}/config/auth"
    data = json.dumps(body).encode("utf-8")
    request = Request(
        url,
        data=data,
        method="PATCH",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    try:
        with urlopen(request, timeout=60) as response:
            payload = response.read()
            return json.loads(payload) if payload else {}
    except HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise PushError(
            f"PATCH auth config failed (HTTP {exc.code}): {detail}"
        ) from exc
    except (URLError, TimeoutError) as exc:
        reason = exc.reason if isinstance(exc, URLError) else exc
        raise PushError(f"PATCH auth config failed: {reason}") from exc
    except json.JSONDecodeError as exc:
        raise PushError("PATCH auth config returned invalid JSON") from exc


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Push invite/recovery email templates to a Supabase project."
    )
    parser.add_argument(
        "--project-ref",
        default=os.environ.get("SUPABASE_PROJECT_REF", "").strip(),
        help="Supabase project ref (or set SUPABASE_PROJECT_REF)",
    )
    parser.add_argument(
        "--access-token",
        default=os.environ.get("SUPABASE_ACCESS_TOKEN", "").strip(),
        help="Management API access token (or set SUPABASE_ACCESS_TOKEN)",
    )
    parser.add_argument(
        "--asset-base-url",
        default=os.environ.get("EMAIL_ASSET_BASE_URL", "").strip() or None,
        help="Optional absolute origin for /email/hafb-logo.png",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print payload sizes and exit without calling the API",
    )
    args = parser.parse_args(argv)

    if not args.project_ref:
        raise PushError("SUPABASE_PROJECT_REF / --project-ref is required")
    if not args.access_token and not args.dry_run:
        raise PushError("SUPABASE_ACCESS_TOKEN / --access-token is required")

    invite_html = prepare_template_html(
        read_template("invite.html"), args.asset_base_url
    )
    recovery_html = prepare_template_html(
        read_template("recovery.html"), args.asset_base_url
    )

    body = {
        "mailer_subjects_invite": INVITE_SUBJECT,
        "mailer_templates_invite_content": invite_html,
        "mailer_subjects_recovery": RECOVERY_SUBJECT,
        "mailer_templates_recovery_content": recovery_html,
    }

    print(f"Project ref: {args.project_ref}")
    print(f"Invite HTML:   {len(invite_html)} chars")
    print(f"Recovery HTML: {len(recovery_html)} chars")
    if args.asset_base_url:
        print(f"Asset base:    {args.asset_base_url}")

    if args.dry_run:
        print("Dry run — not calling the Management API.")
        return 0

    result = patch_auth_config(args.project_ref, args.access_token, body)
    # Confirm the fields we care about came back.
    for key in (
        "mailer_subjects_invite",
        "mailer_subjects_recovery",
        "mailer_templates_invite_content",
        "mailer_templates_recovery_content",
    ):
        value = result.get(key)
        if value is None:
            print(f"Warning: response missing {key}", file=sys.stderr)
        elif key.endswith("_content"):
            print(f"Updated {key} ({len(value)} chars)")
        else:
            print(f"Updated {key}: {value!r}")

    print("Done. Check Authentication → Email Templates in the Supabase dashboard.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except PushError as exc:
        print(f"error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
