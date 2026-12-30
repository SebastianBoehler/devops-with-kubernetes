#!/usr/bin/env bash
set -euo pipefail

output=${1:?Supply the release directory}
: "${REGISTRY:?Set the image repository prefix}"
: "${TAG:?Set the source commit}"

for app in log-output todo; do
  mkdir -p "$output/$app"
  kubectl kustomize "gitops/$app" --load-restrictor LoadRestrictionsNone |
    sed -E "s|image: (dwk-[a-z-]+):[^ ]+|image: $REGISTRY/\\1:$TAG|;s/imagePullPolicy: Never/imagePullPolicy: IfNotPresent/" \
    > "$output/$app/resources.yaml"
done
