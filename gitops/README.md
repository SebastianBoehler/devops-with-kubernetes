# GitOps on k3d

A push to `main` or a tag starts the [GitHub Actions workflow](../.github/workflows/gitops.yaml). It builds Linux images for amd64 and arm64, tags them with the source commit SHA and pushes them to GitHub Container Registry. After all pushes succeed, [render.sh](render.sh) combines the manifests with Kustomize and writes the image references into the release files.

Main updates Log output and Todo staging. Tags update only Todo production. Each run keeps the other environment at its previous revision.

The workflow commits only the generated manifests to the `gitops` branch. Argo CD watches that branch and applies changes automatically. The workflow has no cluster credentials. Make changes on `main` because the next build replaces the generated files.

## Install Argo CD

Start a fresh [local cluster](../README.md#local-cluster). Run these commands once from the repository root. The [project](project.yaml) restricts the source repository and destination namespaces.

```sh
kubectl create namespace argocd
kubectl apply --server-side -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/core-install.yaml
kubectl -n argocd rollout status deployment/argocd-repo-server
kubectl -n argocd rollout status statefulset/argocd-application-controller
kubectl apply -f gitops/project.yaml
```

## Prepare an application namespace

Set `NS` as shown in the application README. Create the database Secret once per namespace and keep it for the lifetime of the database volume.

```sh
kubectl create namespace "$NS"
openssl rand -hex 32 | tr -d '\n' | kubectl -n "$NS" create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
```

For private images, use a temporary Docker configuration with a GitHub username and a token with package read access. Enter the token at the password prompt. Attach the pull Secret before installing the application.

```sh
auth=$(mktemp -d)
docker --config "$auth" login ghcr.io
kubectl -n "$NS" create secret generic ghcr --type=kubernetes.io/dockerconfigjson --from-file=.dockerconfigjson="$auth/config.json"
docker --config "$auth" logout ghcr.io
kubectl -n "$NS" patch serviceaccount default -p '{"imagePullSecrets":[{"name":"ghcr"}]}'
```

## Verify a rollout

After the workflow succeeds, compare the `gitops` branch head with the revision in Argo CD. Allow a few minutes for polling. Both values should match and the application should report `Synced` and `Healthy`.

```sh
git ls-remote origin refs/heads/gitops
kubectl -n argocd get applications -o custom-columns=NAME:.metadata.name,REVISION:.status.sync.revision,SYNC:.status.sync.status,HEALTH:.status.health.status
```
