#!/usr/bin/env bash
set -euo pipefail

: "${REGISTRY:?Set REGISTRY to the Artifact Registry repository}"
: "${TAG:?Set TAG to the image tag}"
source todo_app/gke/branch.sh

if [[ "$BRANCH" != main ]]; then
  if ! preview_exists; then
    kubectl create namespace "$namespace" --dry-run=client -o yaml |
      kubectl label --local -f - "todo-branch=$BRANCH" -o yaml |
      kubectl create -f -
  fi
  secret=$(kubectl -n "$namespace" get secret postgres-password --ignore-not-found -o name)
  if [[ -z "$secret" ]]; then
    openssl rand -hex 32 | tr -d '\n' |
      kubectl -n "$namespace" create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
  fi
fi

bash broadcaster/webhook.sh "$namespace"

kubectl kustomize . |
  sed -e "s|^  namespace: project$|  namespace: $namespace|" \
      -e "s|REGISTRY/|$REGISTRY/|g" -e "s|:TAG$|:$TAG|" |
  kubectl -n "$namespace" apply --validate=strict -f -

for resource in statefulset/postgres deployment/nats deployment/broadcaster deployment/todo-backend deployment/todo-app; do
  kubectl -n "$namespace" rollout status "$resource" --timeout=5m
done
