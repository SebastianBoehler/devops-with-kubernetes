#!/usr/bin/env bash
set -euo pipefail

source todo_app/gke/branch.sh
if [[ "$namespace" == project ]]; then
  echo "Refusing to delete the main environment." >&2
  exit 1
fi

preview_exists || exit 0
kubectl -n "$namespace" delete httproute todo --ignore-not-found --timeout=2m
kubectl -n "$namespace" delete gateway todo --ignore-not-found --timeout=8m
kubectl delete namespace "$namespace" --timeout=5m
