# Ping-pong

## GKE

Follow the [GKE setup](../README.md#gke-setup). From the repository root, initialize PostgreSQL once per namespace. Reuse the same Secret and volume for subsequent deployments.

```sh
kubectl apply -f namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises apply --validate=strict -f postgres/postgres.yaml
kubectl -n exercises rollout status statefulset/postgres --timeout=120s
```

Build for the x86 GKE node and apply the [GKE configuration](kustomization.yaml). PostgreSQL uses the cluster's default storage class.

```sh
docker build --platform linux/amd64 -t "$REGISTRY/dwk-ping-pong:3.1" ping_pong
docker push "$REGISTRY/dwk-ping-pong:3.1"
kubectl kustomize ping_pong | sed "s|REGISTRY/|$REGISTRY/|g" | kubectl apply -f -
kubectl -n exercises rollout status deployment/ping-pong
```

Wait for the LoadBalancer to receive an external IP. Press Ctrl-C to stop watching, then test the counter.

```sh
kubectl -n exercises get service ping-pong -w
ip=$(kubectl -n exercises get service ping-pong -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
curl -fsS "http://$ip/pingpong"
curl -fsS "http://$ip/pingpong"
```

A fresh counter returns `pong 0` and `pong 1`. Health checks on `/` leave the counter unchanged. Remove the load balancer after testing with `kubectl -n exercises delete service ping-pong`.

## Local cluster

Start the [local cluster](../README.md#local-cluster). Run these commands from `ping_pong/`.

Create the database password once per namespace. Reuse the same Secret while the volume exists.

```sh
kubectl apply -f ../namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises apply --validate=strict -f ../postgres/postgres.yaml
kubectl -n exercises rollout status statefulset/postgres --timeout=120s
```

The [PostgreSQL StatefulSet](../postgres/postgres.yaml) runs one replica in `exercises`. Its headless Service is named `postgres`. The client reads connection settings from the `postgres-client` ConfigMap and the password from the `postgres-password` Secret.

Deploy the application.

```sh
docker build -t dwk-ping-pong:2.7 .
k3d image import dwk-ping-pong:2.7 -c dwk-helsinki
kubectl apply -f manifests/
kubectl -n exercises rollout status deployment/ping-pong
```

Deploy [Log output](../log_output/) in the same namespace to install the shared Ingress. With an empty database, the first [ping](http://127.0.0.1:8081/pingpong) returns `pong 0`. The [status page](http://127.0.0.1:8081/status) then shows `Ping / Pongs: 1`.

Only `GET /pingpong` increments the counter. Log output reads it from `GET http://ping-pong/count` inside the cluster. A single SQL update increments the counter and returns its previous value.

Check `/status` before and after replacing the Pods. The count should stay the same.

```sh
kubectl -n exercises rollout restart deployment/ping-pong
kubectl -n exercises rollout status deployment/ping-pong
kubectl -n exercises rollout restart statefulset/postgres
kubectl -n exercises rollout status statefulset/postgres
```
