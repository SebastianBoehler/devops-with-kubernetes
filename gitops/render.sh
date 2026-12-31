#!/usr/bin/env bash
set -euo pipefail

output=${1:?Supply the release directory}
: "${REGISTRY:?Set the image repository prefix}"
: "${TAG:?Set the source commit}"

render() {
  mkdir -p "$output/$2"
  kubectl kustomize "gitops/$1" --load-restrictor LoadRestrictionsNone |
    sed -E "s|image: (dwk-[a-z-]+):[^ ]+|image: $REGISTRY/\\1:$TAG|;s/imagePullPolicy: Never/imagePullPolicy: IfNotPresent/" \
    > "$output/$2/resources.yaml"
}

case "$GITHUB_REF" in
  refs/heads/main)
    render log-output log-output
    render todo/staging todo-staging
    ;;
  refs/tags/*) render todo/production todo-production ;;
  *) exit 1 ;;
esac
