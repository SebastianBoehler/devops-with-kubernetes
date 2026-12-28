# Ping-pong

Start the [local cluster](../README.md#local-cluster). Run these commands from `ping_pong/`.

```sh
docker build -t dwk-ping-pong:2.1 .
k3d image import dwk-ping-pong:2.1 -c dwk-helsinki
kubectl apply -f ../namespaces/exercises.yaml
kubectl apply -f manifests/
kubectl -n exercises rollout status deployment/ping-pong
```

Deploy [Log output](../log_output/) in the same namespace to install the shared Ingress. The first [ping](http://127.0.0.1:8081/pingpong) returns `pong 0`. The [status page](http://127.0.0.1:8081/status) then shows `Ping / Pongs: 1`.

Only `GET /pingpong` increments the counter. Log output reads it from `GET http://ping-pong/count` inside the cluster. Restarting Ping-pong resets its in-memory count.
