# DummySite

A `DummySite` turns `spec.website_url` into a local HTML snapshot. The controller lists existing sites, then watches for additions and changes from that resource version. It applies a Deployment and a ClusterIP Service named `site-<name>` for each site. Kubernetes removes both through owner references.

An init container downloads the page into an `emptyDir`. NGINX serves that directory read-only. Each new Pod fetches the HTML once. Linked assets are not copied.

## Run on k3d

Use a fresh cluster with network policy enforcement. Run from this directory. Set `CLUSTER` to the k3d cluster name and check that kubectl points to it.

```sh
test "$(kubectl config current-context)" = "k3d-${CLUSTER:?Set CLUSTER}"
docker build -t dwk-dummysite:5.1 .
k3d image import dwk-dummysite:5.1 -c "$CLUSTER"
kubectl create namespace dummy-sites
kubectl apply -f manifests/crd.yaml
kubectl wait --for=condition=Established crd/dummysites.stable.dwk
kubectl -n dummy-sites apply -f manifests/rbac.yaml -f manifests/egress.yaml
kubectl -n dummy-sites apply -f manifests/deployment.yaml
kubectl -n dummy-sites rollout status deployment/dummysite-controller
kubectl -n dummy-sites apply -f example.yaml
kubectl -n dummy-sites wait --for=create deployment/site-example --timeout=60s
kubectl -n dummy-sites rollout status deployment/site-example
kubectl -n dummy-sites port-forward service/site-example 8080:80
```

Open [the copy](http://localhost:8080/) and compare it with [the original](https://example.com/). Change `website_url` and reapply the example to trigger a rollout. Restart port forwarding after the Pod changes.

Use trusted public URLs. The download has a 30-second timeout and a 10 MiB limit. The site Pod has no service account token. The egress policy allows cluster DNS and restricts web requests to ports 80 and 443 outside the listed IPv4 ranges. Inspect failures with `kubectl -n dummy-sites logs deployment/site-example -c download`.

## Remove the example

Stop port forwarding. Delete the site and verify that its resources disappear.

```sh
kubectl -n dummy-sites delete -f example.yaml
kubectl -n dummy-sites wait --for=delete deployment/site-example service/site-example --timeout=90s
```

On a dedicated test cluster, remove the namespace and the cluster-wide definition when finished. Deleting the definition removes all DummySite objects in every namespace.

```sh
kubectl delete namespace dummy-sites
kubectl delete -f manifests/crd.yaml
```
