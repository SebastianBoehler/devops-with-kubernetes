#!/usr/bin/env bash
set -euo pipefail

: "${REGISTRY:?Set REGISTRY to the Artifact Registry repository}"
: "${TAG:?Set TAG to the image tag}"

for app in todo_app todo_backend todo_job broadcaster; do
  image="$REGISTRY/dwk-${app//_/-}:$TAG"
  docker build --platform linux/amd64 -t "$image" "$app"
  docker push "$image"
done
