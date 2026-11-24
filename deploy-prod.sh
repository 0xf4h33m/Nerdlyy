#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$project_root"

npx vercel build --prod --yes
npx vercel deploy --prebuilt --prod --yes
