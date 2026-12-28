#!/usr/bin/env bash

: "${BRANCH:?Set BRANCH to the Git branch name}"
if [[ ! "$BRANCH" =~ ^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$ ]]; then
  echo "Use a branch name that is a valid Kubernetes namespace." >&2
  exit 1
fi

if [[ "$BRANCH" == main ]]; then
  namespace=project
elif (( ${#BRANCH} <= 58 )); then
  namespace="todo-$BRANCH"
else
  namespace="long-$(printf %s "$BRANCH" | shasum -a 256 | cut -c1-58)"
fi

preview_exists() {
  local owner
  owner=$(kubectl get namespace "$namespace" --ignore-not-found \
    -o 'jsonpath={.metadata.name}/{.metadata.labels.todo-branch}') || exit 1
  [[ -n "$owner" ]] || return 1
  if [[ "$owner" != "$namespace/$BRANCH" ]]; then
    echo "Namespace $namespace does not belong to this branch." >&2
    exit 1
  fi
}
