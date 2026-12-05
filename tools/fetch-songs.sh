#!/usr/bin/env bash
# Build-time fetch of the private song files (kept out of this public repo) into public/audio/songs/.
# Credentials (env only, never committed): SONGS_DEPLOY_KEY = base64 of a read-only deploy key for the private
# songs repo (tried first), else SONGS_GH_TOKEN = a GitHub token that can read it.
# Never fails the build: without credentials (or on error) the game just uses its fallback music.
SONGS_REPO="${SONGS_REPO:-saltyhq/always-songs}"
DEST="$(cd "$(dirname "$0")/.." && pwd)/public/audio/songs"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
mkdir -p "$DEST"
ok=0
if [ -n "$SONGS_DEPLOY_KEY" ]; then
  if echo "$SONGS_DEPLOY_KEY" | base64 -d > "$TMP/key" 2>/dev/null && chmod 600 "$TMP/key" &&
     GIT_SSH_COMMAND="ssh -i $TMP/key -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=$TMP/kh" \
     git clone -q --depth 1 "git@github.com:$SONGS_REPO.git" "$TMP/repo" >"$TMP/err" 2>&1; then ok=1
  else echo "fetch-songs: deploy-key clone failed: $(tail -2 "$TMP/err" | tr '\n' ' ')"; fi
fi
if [ "$ok" != 1 ] && [ -n "$SONGS_GH_TOKEN" ]; then
  rm -rf "$TMP/repo"
  if git clone -q --depth 1 "https://x-access-token:$SONGS_GH_TOKEN@github.com/$SONGS_REPO.git" "$TMP/repo" >"$TMP/err" 2>&1; then ok=1
  else echo "fetch-songs: token clone failed"; fi
fi
if [ "$ok" = 1 ] && ls "$TMP"/repo/*.mp3 >/dev/null 2>&1; then
  cp "$TMP"/repo/*.mp3 "$DEST"/ && echo "fetch-songs: installed $(ls "$DEST"/*.mp3 | wc -l) song file(s)"
else
  echo "fetch-songs: no songs fetched; using fallback music"
fi
exit 0
