#!/usr/bin/env bash
set -euo pipefail

: "${REGISTRY:?Set REGISTRY to the Artifact Registry repository}"
: "${TAG:?Set TAG to the image tag}"

kubectl kustomize . |
  sed -e "s|REGISTRY/|$REGISTRY/|g" -e "s|:TAG$|:$TAG|" |
  kubectl apply --validate=strict -f -

for resource in statefulset/postgres deployment/todo-backend deployment/todo-app; do
  kubectl -n project rollout status "$resource" --timeout=5m
done
