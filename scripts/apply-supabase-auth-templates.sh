#!/usr/bin/env bash
set -euo pipefail
PROJECT_REF="luyzebtbpzlfgxnxdmpa"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIRMATION_FILE="$ROOT/supabase/templates/confirmation.html"
RECOVERY_FILE="$ROOT/supabase/templates/recovery.html"
[[ -f "$CONFIRMATION_FILE" && -f "$RECOVERY_FILE" ]] || { echo "Template files are missing." >&2; exit 1; }
[[ -t 0 ]] || { echo "Run in an interactive terminal; token input is hidden." >&2; exit 1; }
read -r -s -p "Supabase Personal Access Token (input hidden): " SUPABASE_ACCESS_TOKEN
printf '\n'
[[ -n "$SUPABASE_ACCESS_TOKEN" ]] || { echo "No token supplied; nothing changed." >&2; exit 1; }
export SUPABASE_ACCESS_TOKEN PROJECT_REF CONFIRMATION_FILE RECOVERY_FILE
python3 - <<'PY'
import json, os, urllib.request, urllib.error
ref=os.environ["PROJECT_REF"]
url=f"https://api.supabase.com/v1/projects/{ref}/config/auth"
headers={"Authorization":"Bearer "+os.environ["SUPABASE_ACCESS_TOKEN"],"Accept":"application/json"}
def call(method,payload=None):
    data=None if payload is None else json.dumps(payload).encode()
    h=dict(headers)
    if data is not None: h["Content-Type"]="application/json"
    req=urllib.request.Request(url,data=data,headers=h,method=method)
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            body=r.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        if e.code in (401,403): raise SystemExit("Supabase rejected the token. Use a project-scoped PAT with project configuration write permission.")
        raise SystemExit(f"Supabase Management API HTTP {e.code}: "+e.read().decode("utf-8","replace")[:1000])
    except urllib.error.URLError as e: raise SystemExit(f"Management API connection failed: {e.reason}")
current=call("GET")
smtp_host=str(current.get("smtp_host") or "").strip()
if not smtp_host:
    raise SystemExit("Custom SMTP is not configured. This Free-plan project was created after 2026-06-03; custom templates require custom SMTP. Configure and verify Resend SMTP first. Nothing changed.")
with open(os.environ["CONFIRMATION_FILE"],encoding="utf-8") as f: confirmation=f.read()
with open(os.environ["RECOVERY_FILE"],encoding="utf-8") as f: recovery=f.read()
payload={
 "mailer_subjects_confirmation":"Welcome to Nerdlyy — confirm your email",
 "mailer_templates_confirmation_content":confirmation,
 "mailer_subjects_recovery":"Reset your Nerdlyy password",
 "mailer_templates_recovery_content":recovery,
}
call("PATCH",payload)
saved=call("GET")
checks={
 "confirmation subject":saved.get("mailer_subjects_confirmation")==payload["mailer_subjects_confirmation"],
 "confirmation HTML":saved.get("mailer_templates_confirmation_content")==confirmation,
 "recovery subject":saved.get("mailer_subjects_recovery")==payload["mailer_subjects_recovery"],
 "recovery HTML":saved.get("mailer_templates_recovery_content")==recovery,
}
for name,ok in checks.items(): print(("PASS" if ok else "FAIL")+"  "+name)
if not all(checks.values()): raise SystemExit("Read-back verification failed; inspect Supabase Auth > Email Templates.")
print("Both templates saved and verified. Configured SMTP host: "+smtp_host)
PY
unset SUPABASE_ACCESS_TOKEN
