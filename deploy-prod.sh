#!/usr/bin/env bash
set -Eeuo pipefail

project_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
frontend_root="$project_root/web/frontend"
primary_domain="nerdlyy.tech"
primary_origin="https://$primary_domain"
vercel_dir="$project_root/.vercel"
output_dir="$vercel_dir/output"
next_build_dir="$frontend_root/.next"
# Use the Vercel CLI already available through npx on this machine.
vercel_cli=(npx vercel)

fail() {
  printf '\n[deploy] ERROR: %s\n' "$*" >&2
  exit 1
}

log() {
  printf '\n[deploy] [%s] %s\n' "$(date '+%H:%M:%S')" "$*"
}

# Keep the log useful for performance debugging without hiding the command's
# normal output. Bash's SECONDS counter avoids an extra external timer process.
timed() {
  local description="$1"
  shift
  local started_at=$SECONDS
  if "$@"; then
    log "$description completed in $((SECONDS - started_at))s."
  else
    local status=$?
    log "$description failed after $((SECONDS - started_at))s (exit $status)."
    return "$status"
  fi
}

cd "$project_root"

# Refuse to deploy from an unlinked/wrong Vercel project. This repository is a
# monorepo, but the linked Vercel project root is intentionally web/frontend.
[[ -f "$vercel_dir/project.json" ]] || fail "Missing .vercel/project.json. Link the Nerdlyy Vercel project from the repository root first."
[[ -f "$frontend_root/package.json" ]] || fail "Missing web/frontend/package.json."
[[ -f "$frontend_root/scripts/sanitize-vercel-traces.mjs" ]] || fail "Missing the deployment trace sanitizer."

project_settings="$(node - "$vercel_dir/project.json" <<'NODE'
const fs = require('node:fs');
const project = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const settings = project.settings ?? {};
process.stdout.write(JSON.stringify({
  name: project.projectName ?? '',
  rootDirectory: settings.rootDirectory ?? '',
  installCommand: settings.installCommand ?? '',
  buildCommand: settings.buildCommand ?? '',
}));
NODE
)"
project_name="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).name)' "$project_settings")"
project_root_directory="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).rootDirectory)' "$project_settings")"
project_install_command="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).installCommand)' "$project_settings")"
project_build_command="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).buildCommand)' "$project_settings")"

[[ "$project_root_directory" == "web/frontend" ]] || fail "Vercel Root Directory is '$project_root_directory', expected 'web/frontend'. Refusing to build/deploy the wrong directory."

# .vercel/project.json is a partial CLI link cache; command settings may be omitted.
# Validate cached values when present, but let the remote Vercel project remain authoritative.
if [[ -n "$project_install_command" && "$project_install_command" != "npm ci" ]]; then
  fail "Cached Vercel Install Command is '$project_install_command', expected 'npm ci'."
fi
if [[ -n "$project_build_command" && "$project_build_command" != "npm run build" ]]; then
  fail "Cached Vercel Build Command is '$project_build_command', expected 'npm run build'."
fi

command -v npx >/dev/null 2>&1 || fail "npx is not installed."
command -v node >/dev/null 2>&1 || fail "Node.js is not installed."
command -v npm >/dev/null 2>&1 || fail "npm is not installed."
command -v flock >/dev/null 2>&1 || fail "flock is required to prevent overlapping production deployments."

# The production build and Next.js runtime share web/frontend/.next. Refuse
# to clean it while a dev/start process from this specific app is using it.
active_next_processes="$(node - "$frontend_root" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = fs.realpathSync(process.argv[2]);
const matches = [];
for (const entry of fs.readdirSync('/proc')) {
  if (!/^\d+$/u.test(entry)) continue;
  const proc = path.join('/proc', entry);
  try {
    const cwd = fs.realpathSync(path.join(proc, 'cwd'));
    if (cwd !== root) continue;
    const command = fs.readFileSync(path.join(proc, 'cmdline'), 'utf8').replace(/\0/gu, ' ').trim();
    if (/\bnext\s+(?:dev|start|build)\b|\bnext-build\b|\bnext-server\s+\(/u.test(command)) {
      matches.push(entry + ' ' + command);
    }
  } catch {
    // Processes can exit or become inaccessible while /proc is being scanned.
  }
}
process.stdout.write(matches.join('\n'));
NODE
)"
if [[ -n "$active_next_processes" ]]; then
  printf '[deploy] A Next.js process from this app is currently running:\n%s\n' "$active_next_processes" >&2
  fail "Stop the Nerdlyy Next.js dev/start server(s), then rerun ./deploy-prod.sh. A clean production build must not share .next with a running app."
fi

# Serialize deployments so one run cannot replace .vercel/output while another
# run is uploading it.
exec 9>"$vercel_dir/deploy-prod.lock"
flock -n 9 || fail "Another Nerdlyy production deployment is already running."

head_sha="$(git -C "$project_root" rev-parse --short HEAD 2>/dev/null || printf 'unknown')"
dirty_count="$(git -C "$project_root" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
log "Project: ${project_name:-unknown}"
log "Vercel root: $project_root/$project_root_directory"
log "Git HEAD: $head_sha · changed/untracked paths: $dirty_count"
if [[ "$dirty_count" != "0" ]]; then
  log "Deploying the current local working tree, including its uncommitted changes."
fi

# Always refresh production settings/secrets before building locally. The
# project uses prebuilt deployments intentionally because build-time assets
# and workspace packages live outside the web/frontend root directory.
log "Refreshing production Vercel settings and environment variables."
timed "Vercel production settings refresh" "${vercel_cli[@]}" pull --yes --environment=production

# Pull may refresh local project settings, so verify the monorepo target again.
refreshed_project_settings="$(node - "$vercel_dir/project.json" <<'NODE'
const fs = require('node:fs');
const project = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
process.stdout.write(JSON.stringify(project.settings ?? {}));
NODE
)"
project_root_directory="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).rootDirectory ?? "")' "$refreshed_project_settings")"
project_install_command="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).installCommand ?? "")' "$refreshed_project_settings")"
project_build_command="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).buildCommand ?? "")' "$refreshed_project_settings")"
[[ "$project_root_directory" == "web/frontend" ]] || fail "The refreshed Vercel Root Directory is '$project_root_directory', not 'web/frontend'."
if [[ -n "$project_install_command" && "$project_install_command" != "npm ci" ]]; then
  fail "The refreshed cached Vercel Install Command is '$project_install_command', not 'npm ci'."
fi
if [[ -n "$project_build_command" && "$project_build_command" != "npm run build" ]]; then
  fail "The refreshed cached Vercel Build Command is '$project_build_command', not 'npm run build'."
fi

# Build every first-party AI-system package from source before Next.js. The
# frontend directly consumes board/brain/renderer, while the remaining packages
# are independently versioned parts of the same product and must not be left
# with stale dist output after source changes. Discover package folders instead
# of maintaining a partial hard-coded list, so newly added packages join this
# build gate automatically.
mapfile -t local_packages < <(
  find "$project_root/ai-system" -mindepth 2 -maxdepth 2 -type f -name package.json \
    -printf '%h\n' | sort | sed "s#^$project_root/ai-system/##"
)
(( ${#local_packages[@]} > 0 )) || fail "No buildable first-party packages were found under ai-system/."

# These are the local file: dependencies that the frontend package-lock must
# link back to the freshly built source package directories. This is distinct
# from local_packages above, which intentionally includes every AI package.
frontend_local_packages=(board brain renderer)

log "Synchronizing shared AI contracts before rebuilding all ${#local_packages[@]} AI-system packages."
node "$project_root/ai-system/shared/scripts/sync-contracts.mjs"
for package in "${local_packages[@]}"; do
  package_dir="$project_root/ai-system/$package"
  [[ -s "$package_dir/package.json" ]] || fail "Missing package manifest: $package_dir/package.json"
  package_name="$(node - "$package_dir/package.json" <<'NODE'
const fs = require('node:fs');
const pkg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (typeof pkg.name !== 'string' || !pkg.name.startsWith('@nerdlyy/') ||
    pkg.name.length === '@nerdlyy/'.length || typeof pkg.scripts?.build !== 'string') {
  throw new Error(`Expected a buildable first-party @nerdlyy/* package: ${process.argv[2]}`);
}
process.stdout.write(pkg.name);
NODE
)" || fail "Invalid first-party package manifest: $package_dir/package.json"
  [[ -s "$package_dir/package-lock.json" ]] || fail "Missing lockfile for $package_name; refusing a non-reproducible install."

  # Reuse this package's node_modules only while its manifest, lockfile and
  # runtime/toolchain fingerprint remain identical. npm ci runs only when
  # those dependency inputs change or the compiler installation is incomplete.
  install_fingerprint="$(node - "$package_dir" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = process.argv[2];
const hash = createHash('sha256');
for (const name of ['package.json', 'package-lock.json', '.npmrc']) {
  const file = path.join(root, name);
  if (fs.existsSync(file)) hash.update(name).update('\0').update(fs.readFileSync(file)).update('\0');
}
hash.update(process.version).update('\0').update(process.platform).update('\0').update(process.arch);
hash.update(execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim());
process.stdout.write(hash.digest('hex'));
NODE
)"
  install_marker="$package_dir/node_modules/.nerdlyy-deploy-install-fingerprint"
  if [[ ! -x "$package_dir/node_modules/.bin/tsc" || "$(cat "$install_marker" 2>/dev/null || true)" != "$install_fingerprint" ]]; then
    log "Installing $package_name dependencies from its lockfile (cache-aware)."
    timed "$package_name dependency installation" npm ci --prefix "$package_dir" --include=dev --prefer-offline --no-audit --no-fund
    mkdir -p "$package_dir/node_modules"
    printf '%s\n' "$install_fingerprint" > "$install_marker"
  else
    log "Reusing $package_name dependencies; manifest, lockfile and toolchain are unchanged."
  fi

  # Deliberately do not consult a previous build fingerprint or dist files.
  # Every package build runs on every production deployment; its build script
  # cleans dist first and compiles the current TypeScript/source tree.
  log "Rebuilding $package_name from current source (no compiled-artifact reuse)."
  timed "$package_name fresh source build" npm run --prefix "$package_dir" build

  # Validate every concrete package export, not merely the root entry point.
  # This catches missing browser/server/Three.js subpath outputs before Vercel
  # bundles a frontend against stale or incomplete package artifacts.
  node - "$package_dir" "$package_name" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = process.argv[2];
const expectedName = process.argv[3];
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (pkg.name !== expectedName) throw new Error(`Package manifest changed during build: expected ${expectedName}, found ${pkg.name}`);
const targets = new Set();
function collect(value) {
  if (typeof value === 'string') {
    if (value.startsWith('./') && !value.includes('*')) targets.add(value);
    return;
  }
  if (Array.isArray(value)) { for (const item of value) collect(item); return; }
  if (value && typeof value === 'object') for (const item of Object.values(value)) collect(item);
}
collect(pkg.exports);
if (!targets.size) throw new Error(`${pkg.name} declares no concrete package exports.`);
const missing = [...targets].filter(target => !fs.existsSync(path.resolve(root, target)));
if (missing.length) throw new Error(`${pkg.name} build is missing exported files: ${missing.join(', ')}`);
console.log(`[deploy] ${pkg.name}: verified ${targets.size} exported source-build artifacts.`);
NODE
done

# Vercel's configured installCommand is `npm ci`, which performs its own
# node_modules cleanup. Do not pre-delete the same large directory here.

# Discard every prior build artifact and compiler cache. Dependencies may be
# reused, but neither Next.js output nor its incremental cache can contribute
# stale route chunks, Brain bundles, traces or Build Output API files.
log "Removing all previous Vercel and Next.js build artifacts (including .next/cache)."
rm -rf -- "$output_dir" "$next_build_dir"

build_started_at="$(date +%s)"
log "Building a fresh production artifact from the current source tree."
npm_config_prefer_offline=true npm_config_audit=false npm_config_fund=false \
  timed "Vercel production build" "${vercel_cli[@]}" build --prod --yes --cwd "$project_root"

# SEO release gate: inspect the exact generated artifacts before they can be
# uploaded. This catches a stale www canonical, old-host sitemap, or robots
# directive even when Next/Vercel reports a successful build.
log "Validating production SEO artifacts use $primary_origin."
node - "$project_root" "$output_dir" "$primary_origin" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [root, output, origin] = process.argv.slice(2);
const candidates = [output, path.join(root, 'web/frontend/.next')];
const found = [];
function walk(dir, depth = 0) {
  if (depth > 12) return;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.git', 'cache'].includes(entry.name)) walk(full, depth + 1);
    } else if (['sitemap.xml', 'sitemap.xml.body', 'robots.txt', 'robots.txt.body', 'index.html'].includes(entry.name)) {
      found.push(full);
    }
  }
}
for (const dir of candidates) walk(dir);
const unique = [...new Set(found)];
const read = (names) => unique.filter(file => names.includes(path.basename(file))).map(file => ({ file, body: fs.readFileSync(file, 'utf8') }));
const sitemapFiles = read(['sitemap.xml', 'sitemap.xml.body']).filter(x => x.body.includes('<urlset') || x.body.includes('<sitemapindex'));
const robotsFiles = read(['robots.txt', 'robots.txt.body']).filter(x => x.body.includes('User-agent:') || x.body.includes('User-Agent:'));
// The real site homepage is Next's root route. Public embedded experiences
// (for example /rooms/future-learning-studio/index.html) are intentionally
// standalone HTML documents and must not be treated as the canonical homepage.
const homepagePath = path.join(root, 'web/frontend/.next/server/app/index.html');
const homepageFiles = read(['index.html']).filter(x => path.resolve(x.file) === path.resolve(homepagePath));
if (!sitemapFiles.length) throw new Error('No generated sitemap XML was found in the production build output.');
if (!robotsFiles.length) throw new Error('No generated robots.txt was found in the production build output.');
if (!homepageFiles.length) throw new Error('No prerendered homepage HTML was found to verify its canonical.');
let sitemapUrlCount = 0;
for (const item of sitemapFiles) {
  const urls = [...item.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].trim());
  if (!urls.length) throw new Error('Sitemap has no <loc> URLs: ' + item.file);
  const duplicates = urls.length - new Set(urls).size;
  if (duplicates) throw new Error('Sitemap contains ' + duplicates + ' duplicate URLs: ' + item.file);
  const wrongHosts = urls.filter(url => !url.startsWith(origin + '/'));
  if (wrongHosts.length) throw new Error('Sitemap contains ' + wrongHosts.length + ' non-canonical host URLs; first: ' + wrongHosts[0]);
  sitemapUrlCount = Math.max(sitemapUrlCount, urls.length);
}
for (const item of robotsFiles) {
  if (!item.body.includes('Sitemap: ' + origin + '/sitemap.xml')) throw new Error('robots.txt does not advertise the canonical sitemap: ' + item.file);
  if (/^Host:/im.test(item.body)) throw new Error('robots.txt contains a non-standard Host directive: ' + item.file);
  if (/www\.nerdlyy\.tech|nerdlyy\.vercel\.app/i.test(item.body)) throw new Error('robots.txt contains an old hostname: ' + item.file);
}
for (const item of homepageFiles) {
  const canonicals = [...item.body.matchAll(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/gi)].map(match => match[1]);
  if (!canonicals.length) throw new Error('Homepage is missing a canonical link: ' + item.file);
  if (canonicals.some(url => url !== origin && url !== origin + '/')) throw new Error('Homepage canonical is not on the primary origin ' + origin + ': ' + item.file + '; found ' + canonicals.join(', '));
  if (/og:url" content="https:\/\/www\.nerdlyy\.tech/i.test(item.body)) throw new Error('Homepage Open Graph URL still uses www: ' + item.file);
}
console.log('[deploy] SEO verified: ' + sitemapUrlCount + ' unique apex-domain sitemap URLs; robots sitemap and homepage canonical use ' + origin + '.');
NODE

# Confirm Vercel's clean install linked the exact freshly-built local packages.
for package in "${frontend_local_packages[@]}"; do
  package_dir="$project_root/ai-system/$package"
  linked_package="$frontend_root/node_modules/@nerdlyy/$package"
  [[ -L "$linked_package" ]] || fail "Vercel install did not create the local @nerdlyy/$package package link."
  [[ "$(realpath "$linked_package")" == "$(realpath "$package_dir")" ]] || fail "Vercel installed @nerdlyy/$package from an unexpected location."
  [[ -s "$linked_package/dist/index.js" && -s "$linked_package/dist/index.d.ts" ]] || fail "Vercel install is linked to an unbuilt @nerdlyy/$package package."
done

# A successful command is not enough: refuse to upload unless Vercel produced
# a new, complete Production Build Output API directory during this run.
[[ -s "$output_dir/builds.json" ]] || fail "vercel build did not create .vercel/output/builds.json. No deployment was uploaded."
[[ -d "$output_dir/static" ]] || fail "The fresh build is missing .vercel/output/static."
[[ -d "$output_dir/functions" ]] || fail "The fresh build is missing .vercel/output/functions."

build_manifest_mtime="$(stat -c '%Y' "$output_dir/builds.json")"
(( build_manifest_mtime >= build_started_at )) || fail "The Build Output manifest is older than this build run. Refusing to upload stale prebuilt output."

node - "$output_dir/builds.json" <<'NODE'
const fs = require('node:fs');
const file = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
if (manifest.target !== 'production') {
  throw new Error(`Expected a Production build, got target=${String(manifest.target)}`);
}
if (!Array.isArray(manifest.builds) || manifest.builds.length === 0) {
  throw new Error('Vercel Build Output manifest has no builders.');
}
console.log(`[deploy] Build target verified: ${manifest.target}; builders: ${manifest.builds.length}; CLI: ${manifest.cliVersion ?? 'unknown'}.`);
NODE

static_file_count="$(find "$output_dir/static" -type f | wc -l | tr -d ' ')"
function_count="$(find "$output_dir/functions" -type d -name '*.func' | wc -l | tr -d ' ')"
(( static_file_count > 0 )) || fail "The fresh build contains no static files."
(( function_count > 0 )) || fail "The fresh build contains no serverless functions."
log "Fresh output verified: $static_file_count static files · $function_count functions."

# Keep local .env files out of the prebuilt function manifests before upload.
node "$frontend_root/scripts/sanitize-vercel-traces.mjs"

# Publish the exact source tree that produced the verified production artifact.
# This runs only after a successful fresh build, and before Vercel deployment;
# if GitHub rejects the push, do not deploy code that is not backed up remotely.
command -v git >/dev/null 2>&1 || fail "Git is not installed; cannot publish source to GitHub."
git -C "$project_root" rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "The project is not a Git repository."
branch="$(git -C "$project_root" symbolic-ref --quiet --short HEAD)" || fail "Git is in detached-HEAD state; refusing an automatic push."
[[ -n "$branch" ]] || fail "Could not determine the current Git branch."
git -C "$project_root" remote get-url origin >/dev/null 2>&1 || fail "Git remote 'origin' is not configured."

log "Staging the current Nerdlyy source tree for GitHub."
git -C "$project_root" add --all

# Patch artifacts are local hand-off files, not product source. Keep every
# root/nested .patch file out of deployment commits, including additions,
# modifications and deletions of previously tracked patch files.
while IFS= read -r patch_path; do
  [[ -n "$patch_path" ]] || continue
  git -C "$project_root" reset --quiet -- "$patch_path"
done < <(git -C "$project_root" diff --cached --name-only --diff-filter=ACMRD | grep -E '(^|/)[^/]+\.patch$' || true)
staged_patch_paths="$(git -C "$project_root" diff --cached --name-only --diff-filter=ACMRD | grep -E '(^|/)[^/]+\.patch$' || true)"
[[ -z "$staged_patch_paths" ]] || fail "Patch artifacts are still staged and cannot be included in a deployment commit: $staged_patch_paths"
log "Patch artifacts excluded from the Git commit index."

# Never commit local environment files, private keys, or common credential files,
# even if a future .gitignore change accidentally stops excluding them.
unsafe_staged_paths="$(git -C "$project_root" diff --cached --name-only --diff-filter=ACMR | grep -Ei '(^|/)(\.env($|\.)|id_(rsa|dsa|ecdsa|ed25519)$|[^/]*(secret|credential|private[-_]?key)[^/]*$)|\.(pem|p12|pfx|key)$' | grep -Eiv '(^|/)\.env\.example$' || true)"
[[ -z "$unsafe_staged_paths" ]] || {
  printf '[deploy] Refusing to commit potentially sensitive files:\n%s\n' "$unsafe_staged_paths" >&2
  fail "Remove sensitive files from the Git index and review .gitignore before deploying."
}

# The bundled Three.js runtime contains upstream GLSL preprocessor whitespace;
# keep that vendor file byte-for-byte and check all project-authored changes.
git -C "$project_root" diff --cached --check -- . ':(exclude)web/frontend/public/rooms/future-learning-studio/vendor/three-runtime.js' || fail "Staged changes contain whitespace errors; fix them before deploying."
if ! git -C "$project_root" diff --cached --quiet; then
  commit_message="Deploy Nerdlyy: $(date '+%Y-%m-%d %H:%M:%S %Z')"
  log "Creating Git commit: $commit_message"
  git -C "$project_root" -c core.hooksPath=/dev/null commit -m "$commit_message" || fail "Git commit failed. No production deployment was uploaded."
else
  log "No source changes to commit; pushing the current commit."
fi

log "Pushing $branch to GitHub (origin)."
timed "GitHub source push" git -C "$project_root" push -u origin "$branch" || fail "GitHub push failed. Production deployment cancelled; resolve Git authentication or branch conflicts and retry."

pushed_sha="$(git -C "$project_root" rev-parse --short HEAD)"
log "GitHub push verified locally at $pushed_sha."

# --force guarantees a new deployment is created from this just-built output,
# even if Vercel considers its content identical to a previous deployment.
log "Uploading this fresh build to Production."
timed "Vercel production upload" "${vercel_cli[@]}" deploy --prebuilt --prod --yes --force --archive=tgz

log "Production deploy command completed. Confirm the deployment URL printed above."
