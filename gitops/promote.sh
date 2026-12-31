#!/usr/bin/env bash
set -euo pipefail

case "$GITHUB_REF" in
  refs/heads/main) apps=(log-output todo/staging) ;;
  refs/tags/*) apps=(todo/production) ;;
  *) echo "Unexpected ref: $GITHUB_REF" >&2; exit 1 ;;
esac

for app in "${apps[@]}"; do
  file="$app/kustomization.yaml"
  sed "s/^    newTag: .*/    newTag: $GITHUB_SHA/" "$file" > "$file.tmp"
  mv "$file.tmp" "$file"
  kubectl kustomize "$app" > /dev/null
  git add "$file"
done

git diff --cached --quiet && exit 0
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git commit -m "deploy: $GITHUB_SHA"
git push origin HEAD:main
