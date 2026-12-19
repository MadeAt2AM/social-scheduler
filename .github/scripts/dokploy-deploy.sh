#!/usr/bin/env bash
# social-scheduler: creates (once) and deploys this app on Dokploy.
#
# Safety rules, enforced below:
# - It only ever touches the Dokploy project named $PROJECT_NAME and the
#   compose app named $COMPOSE_NAME inside it. Anything else is never changed.
# - It calls only the endpoints in ALLOWED: no delete or remove calls exist.
# - Secrets are generated once, when the app is first created, and masked.
set -euo pipefail

: "${DOKPLOY_URL:?}"
: "${DOKPLOY_API_KEY:?Add the DOKPLOY_API_KEY repository secret (see DEPLOY.md)}"
: "${PROJECT_NAME:?}"
: "${COMPOSE_NAME:?}"
: "${APP_DOMAIN:?}"
: "${GIT_URL:?}"
GIT_BRANCH="${GIT_BRANCH:-main}"
INSTANCE_ADMIN_EMAILS="${INSTANCE_ADMIN_EMAILS:-}"

API="${DOKPLOY_URL%/}/api"
ALLOWED=" project.all project.create compose.create compose.one compose.update compose.deploy domain.byComposeId domain.create "

call() {
  local method="$1" endpoint="$2" body="${3:-}"
  local base="${endpoint%%\?*}"
  case "$ALLOWED" in
    *" $base "*) ;;
    *) echo "Refusing to call $endpoint: not on the allowed list" >&2; exit 1 ;;
  esac
  local args=(-sS --fail-with-body -X "$method" -H "x-api-key: ${DOKPLOY_API_KEY}" -H "accept: application/json")
  if [ "$method" = "POST" ]; then
    args+=(-H "Content-Type: application/json" --data "$body")
  fi
  curl "${args[@]}" "$API/$endpoint"
}

find_project() {
  call GET project.all | jq -c --arg n "$PROJECT_NAME" '[.[] | select(.name == $n)]'
}

echo "Looking for the Dokploy project \"$PROJECT_NAME\""
matches="$(find_project)"
count="$(echo "$matches" | jq 'length')"
if [ "$count" -gt 1 ]; then
  echo "There are $count projects named \"$PROJECT_NAME\". Rename the extra ones so this workflow knows which is its own. Nothing was changed." >&2
  exit 1
fi
if [ "$count" -eq 0 ]; then
  echo "Creating a new project \"$PROJECT_NAME\""
  call POST project.create "$(jq -nc --arg n "$PROJECT_NAME" '{name:$n, description:"Social scheduler (Postiz). Managed by the MadeAt2AM/social-scheduler GitHub workflow."}')" >/dev/null
  matches="$(find_project)"
  [ "$(echo "$matches" | jq 'length')" -eq 1 ] || { echo "The new project was not found after creating it" >&2; exit 1; }
fi

project="$(echo "$matches" | jq -c '.[0]')"
project_id="$(echo "$project" | jq -r '.projectId')"
# Newer Dokploy versions group apps in environments; older ones keep them on the project
environment_id="$(echo "$project" | jq -r '(.environments // []) | (map(select(.name == "production")) + .)[0].environmentId // empty')"
all_compose="$(echo "$project" | jq -c '[(.compose // [])[], ((.environments // [])[] | (.compose // [])[])]')"
compose_id="$(echo "$all_compose" | jq -r --arg n "$COMPOSE_NAME" '[.[] | select(.name == $n)] | if length == 1 then .[0].composeId else empty end')"
compose_count="$(echo "$all_compose" | jq --arg n "$COMPOSE_NAME" '[.[] | select(.name == $n)] | length')"
if [ "$compose_count" -gt 1 ]; then
  echo "The project has $compose_count apps named \"$COMPOSE_NAME\". Nothing was changed." >&2
  exit 1
fi

created_now=false
if [ -z "$compose_id" ]; then
  echo "Creating the compose app \"$COMPOSE_NAME\" in \"$PROJECT_NAME\""
  if [ -n "$environment_id" ]; then
    body="$(jq -nc --arg n "$COMPOSE_NAME" --arg e "$environment_id" '{name:$n, environmentId:$e, composeType:"docker-compose", description:"Postiz-based social scheduler"}')"
  else
    body="$(jq -nc --arg n "$COMPOSE_NAME" --arg p "$project_id" '{name:$n, projectId:$p, composeType:"docker-compose", description:"Postiz-based social scheduler"}')"
  fi
  call POST compose.create "$body" >/dev/null
  project="$(find_project | jq -c '.[0]')"
  compose_id="$(echo "$project" | jq -r --arg n "$COMPOSE_NAME" '[(.compose // [])[], ((.environments // [])[] | (.compose // [])[])] | map(select(.name == $n)) | .[0].composeId // empty')"
  [ -n "$compose_id" ] || { echo "The new compose app was not found after creating it" >&2; exit 1; }
  created_now=true
fi

# Double-check the app really sits in our project before changing anything
compose_info="$(call GET "compose.one?composeId=${compose_id}")"
owner_project="$(echo "$compose_info" | jq -r '.environment.projectId // .projectId // .environment.project.projectId // empty')"
if [ -n "$owner_project" ] && [ "$owner_project" != "$project_id" ]; then
  echo "The compose app does not belong to \"$PROJECT_NAME\". Nothing was changed." >&2
  exit 1
fi

# A first run that stopped before the source was set is finished now
if [ -z "$(echo "$compose_info" | jq -r '.customGitUrl // empty')" ]; then
  created_now=true
fi

if [ "$created_now" = true ]; then
  echo "Setting the source and a fresh environment (first deploy only)"
  jwt="$(openssl rand -hex 32)"; pg="$(openssl rand -hex 24)"; tpg="$(openssl rand -hex 24)"
  echo "::add-mask::$jwt"; echo "::add-mask::$pg"; echo "::add-mask::$tpg"
  env_text="APP_URL=https://${APP_DOMAIN}
JWT_SECRET=${jwt}
POSTGRES_PASSWORD=${pg}
TEMPORAL_DB_PASSWORD=${tpg}
IMAGE_TAG=latest
SIGNUP_MODE=closed
INSTANCE_ADMIN_EMAILS=${INSTANCE_ADMIN_EMAILS}
STORAGE_QUOTA_GB=10
MEDIA_RETENTION_DAYS=7
API_LIMIT=300
DISABLE_REGISTRATION=false
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=
INSTAGRAM_APP_ID=
INSTAGRAM_APP_SECRET=
THREADS_APP_ID=
THREADS_APP_SECRET=
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
TIKTOK_CLIENT_ID=
TIKTOK_CLIENT_SECRET=
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
X_API_KEY=
X_API_SECRET=
X_CLIENT_ID=
X_CLIENT_SECRET="
  call POST compose.update "$(jq -nc \
    --arg id "$compose_id" --arg url "$GIT_URL" --arg br "$GIT_BRANCH" --arg env "$env_text" \
    '{composeId:$id, sourceType:"git", customGitUrl:$url, customGitBranch:$br, composePath:"./docker-compose.dokploy.yml", env:$env}')" >/dev/null
else
  # Keep every line of the existing environment. Only APP_URL follows
  # APP_DOMAIN, so a domain move updates the app's URLs and nothing else.
  current_env="$(echo "$compose_info" | jq -r '.env // empty')"
  want="APP_URL=https://${APP_DOMAIN}"
  if [ -z "$current_env" ]; then
    echo "Could not read the app's environment; leaving it as it is"
  elif printf '%s\n' "$current_env" | grep -qxF "$want"; then
    echo "The app already exists; keeping its environment as it is"
  else
    new_env="$(jq -rn --arg env "$current_env" --arg want "$want" '
      ($env | split("\n")) as $lines
      | if any($lines[]; startswith("APP_URL=")) then
          $lines | map(if startswith("APP_URL=") then $want else . end)
        else
          [$want] + $lines
        end
      | join("\n")')"
    echo "Pointing APP_URL at https://${APP_DOMAIN}; every other environment line stays the same"
    call POST compose.update "$(jq -nc --arg id "$compose_id" --arg env "$new_env" '{composeId:$id, env:$env}')" >/dev/null
  fi
fi

domains="$(call GET "domain.byComposeId?composeId=${compose_id}")"
if ! echo "$domains" | jq -e --arg h "$APP_DOMAIN" 'any(.[]?; .host == $h)' >/dev/null; then
  echo "Adding the domain $APP_DOMAIN"
  call POST domain.create "$(jq -nc --arg h "$APP_DOMAIN" --arg id "$compose_id" \
    '{host:$h, path:"/", port:5000, https:true, certificateType:"letsencrypt", composeId:$id, serviceName:"postiz", domainType:"compose"}')" >/dev/null
fi

echo "Starting the deploy"
call POST compose.deploy "$(jq -nc --arg id "$compose_id" '{composeId:$id}')" >/dev/null
echo "Deploy started for https://${APP_DOMAIN}. Follow it in Dokploy under $PROJECT_NAME, $COMPOSE_NAME, Deployments."
