# Supabase auth email templates

Email-safe HTML for the two templates this app customizes:

| File | Supabase template | Button |
| --- | --- | --- |
| `invite.html` | Invite user | **Create Account** → `/auth/confirm?…&type=invite&next=/set-password` |
| `recovery.html` | Reset password | **Reset Password** → `/auth/confirm?…&type=recovery&next=/set-password` |

Both use a table layout and inline CSS for Gmail (web/mobile) and Outlook. Image assets live in `frontend/public/email/` (logo + Lucide-style social PNGs).

In the HTML checked into the repo, image `src`s use `http://localhost:3000/email/…` so a local browser preview works while the frontend is running. `scripts/push_email_templates.py` rewrites those to `{{ .SiteURL }}/email/…` (or `EMAIL_ASSET_BASE_URL`) before uploading to Supabase.

## Template variables

- `{{ .Email }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}`
- Invite: `{{ .Data.role }}` (`agent` | `staff`), `{{ .Data.agency_name }}`, optional `first_name` / `firstName`

## Push to hafb-dev

Add to `scripts/.env` (gitignored):

```dotenv
SUPABASE_ACCESS_TOKEN='sbp_…'          # https://supabase.com/dashboard/account/tokens
SUPABASE_PROJECT_REF='your-hafb-dev-ref'
# Optional if Site URL is not the app host:
# EMAIL_ASSET_BASE_URL='https://your-frontend.example'
```

```sh
(
  set -a
  . ./scripts/.env || exit 1
  set +a
  python3 scripts/push_email_templates.py
)
```

Dry run (no API call):

```sh
python3 scripts/push_email_templates.py --project-ref YOUR_REF --dry-run
```
