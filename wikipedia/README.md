# Wikipedia

The [init container](manifests/deployment.yaml) downloads the Kubernetes article into a shared `emptyDir` before NGINX starts. NGINX mounts that directory read-only. The refresh sidecar waits 300–900 seconds between downloads from [Special:Random](https://en.wikipedia.org/wiki/Special:Random). It replaces `index.html` only after a successful, nonempty download.

Run in a fresh namespace on a cluster with outbound HTTPS access.

```sh
kubectl create namespace wikipedia
kubectl -n wikipedia apply -f manifests
kubectl -n wikipedia rollout status deployment/wikipedia
kubectl -n wikipedia port-forward service/wikipedia 8080:80
```

Open [the page](http://127.0.0.1:8080/) and check the title before and after the first refresh. In another terminal, run:

```sh
curl -fsS http://127.0.0.1:8080/ | grep -o '<title>[^<]*</title>'
kubectl -n wikipedia logs deployment/wikipedia -c refresh --timestamps
kubectl -n wikipedia get pods
```

On k3d, the first title was **Kubernetes**. After a 361-second wait the same pod served **Coronilla scorpioides**. Both containers stayed ready with zero restarts.

Stop the port forward and delete the test resources with `kubectl -n wikipedia delete -f manifests`.
