# Log output

## 4.7 GitOps

Follow the [GitOps setup](../gitops/) with `NS=exercises`. The [release](../gitops/log-output/kustomization.yaml) includes both Log output containers, Ping-pong and PostgreSQL. From the repository root, register the [Application](../gitops/log-output/application.yaml) once.

```sh
kubectl apply -f gitops/log-output/application.yaml
kubectl -n argocd get application log-output --watch
```

Once healthy, press Ctrl-C. Change `MESSAGE` in the [ConfigMap](manifests/configmap.yaml), commit and push to `main`. [Verify the rollout](../gitops/#verify-a-rollout), then start the port forward below. The second line of `/status` should show the new message. The new image tag restarts the reader so it picks up the environment change.

```sh
kubectl -n exercises get deployment log-output -o jsonpath='{.spec.template.spec.containers[*].image}'
kubectl -n exercises port-forward service/log-output 8083:80
```

## GKE

Deploy [Ping-pong](../ping_pong/) from the same tag first. Use the same shell and GKE context. From the repository root, build the image for the x86 node and apply the [GKE configuration](kustomization.yaml).

```sh
docker build --platform linux/amd64 -t "$REGISTRY/dwk-log-output:3.2" log_output
docker push "$REGISTRY/dwk-log-output:3.2"
kubectl kustomize log_output | sed "s|REGISTRY/|$REGISTRY/|g" | kubectl apply -f -
kubectl -n exercises rollout status deployment/log-output
kubectl -n exercises wait --for=condition=Programmed gateway/exercises --timeout=10m
kubectl -n exercises get gateway,httproute
```

The [Gateway](gke/gateway.yaml) listens on port 80. The [HTTPRoute](gke/httproute.yaml) sends `/status` to Log output and rewrites the `/pingpong` prefix to `/` before forwarding to Ping-pong. Both Services use ClusterIP. Allow a few minutes for the public address to serve traffic.

```sh
ip=$(kubectl -n exercises get gateway exercises -o jsonpath='{.status.addresses[0].value}')
curl -fsS "http://$ip/status"
curl -fsS "http://$ip/pingpong"
curl -fsS "http://$ip/status"
```

The count on the last line should increase by one. After testing, delete the route with `kubectl -n exercises delete httproute exercises`, then the Gateway with `kubectl -n exercises delete gateway exercises`. Wait for the load balancer to be removed before deleting the cluster.

## Local cluster

The writer creates a UUID at startup and replaces `/status/current.txt` every five seconds. The reader serves that file from the same Pod through a read-only mount of the shared `emptyDir`.

Start the [local cluster](../README.md#local-cluster) and deploy [Ping-pong](../ping_pong/) in the same namespace. Then run these commands from `log_output/`.

```sh
docker build -t dwk-log-output:4.1 .
k3d image import dwk-log-output:4.1 -c dwk-helsinki
kubectl apply -f ../namespaces/exercises.yaml
kubectl apply -f manifests/
kubectl -n exercises rollout status deployment/log-output
kubectl -n exercises logs -f deployment/log-output -c writer
```

Watch two lines. The timestamp changes and the ID stays the same. Press Ctrl-C to stop following the logs. The deployment keeps running.

## Check the status endpoint

Run `kubectl -n exercises port-forward service/log-output 8083:80` and open [the status page](http://127.0.0.1:8083/status). The first two lines show `file content: this text is from file` and `env variable: MESSAGE=hello world`. The [ConfigMap](manifests/configmap.yaml) supplies `/config/information.txt` through a read-only volume and `MESSAGE` through the reader's environment. Restart the Deployment after changing `MESSAGE`.

Compare the third line with the writer logs. It changes every five seconds, independently of page refreshes.

The reader gets the last line from `http://ping-pong/count` through the Kubernetes Service. Refreshing `/status` leaves the count unchanged. Use the [Ping-pong port forward](../ping_pong/#local-cluster) in a second terminal and visit [Ping-pong](http://127.0.0.1:8084/), then refresh `/status` to see the increment.

## Replace the Pod

The [Deployment](manifests/deployment.yaml) asks Kubernetes to maintain one replica. Restart it and wait for the previous Pod to disappear so you follow the new process.

```sh
old_pod=$(kubectl -n exercises get pods -l app=log-output -o name)
kubectl -n exercises rollout restart deployment/log-output
kubectl -n exercises rollout status deployment/log-output
kubectl -n exercises wait --for=delete "$old_pod" --timeout=90s
kubectl -n exercises logs -f deployment/log-output -c writer
```

Compare the UUID before and after the restart. The replacement Pod has a fresh `emptyDir` and the writer generates a new UUID. The count stays the same because Ping-pong stores it in PostgreSQL.

## 4.1 Readiness

The [reader probe](manifests/deployment.yaml) calls `/status`, which reads the shared file and fetches the counter from Ping-pong. The [Ping-pong probe](../ping_pong/manifests/deployment.yaml) calls `/count` to read PostgreSQL without incrementing the counter. Ping-pong retries table initialization on the next request if the database is unavailable.

To test a cold start, use a fresh [local cluster](../README.md#local-cluster). Run these commands from the repository root. Use `jq` to apply only the database Service and ConfigMap.

```sh
kubectl apply -f namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises create --dry-run=client -f postgres/postgres.yaml -o json |
  jq 'select(.kind != "StatefulSet")' | kubectl -n exercises apply -f -
docker build -t dwk-log-output:4.1 log_output
docker build -t dwk-ping-pong:4.1 ping_pong
k3d image import dwk-log-output:4.1 dwk-ping-pong:4.1 -c dwk-helsinki
kubectl apply -f ping_pong/manifests/ -f log_output/manifests/
kubectl -n exercises get pods
```

Once both Pods are running, Log output should show `1/2` and Ping-pong `0/1`. Start PostgreSQL and watch them reach `2/2` and `1/1` with zero restarts.

```sh
kubectl -n exercises apply -f postgres/postgres.yaml
kubectl -n exercises get pods -w
```
