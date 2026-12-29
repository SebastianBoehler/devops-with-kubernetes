#!/usr/bin/env bash
set -euo pipefail

namespace=${1:?Supply the target namespace}
: "${WEBHOOK_URL:?Set WEBHOOK_URL to the generic webhook endpoint}"

printf %s "$WEBHOOK_URL" |
  kubectl -n "$namespace" create secret generic broadcaster-webhook \
    --from-file=WEBHOOK_URL=/dev/stdin --dry-run=client -o yaml |
  kubectl -n "$namespace" apply --server-side -f -
