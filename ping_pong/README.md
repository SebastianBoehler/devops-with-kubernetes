# Ping-pong

Start the [local cluster](../README.md#local-cluster) and deploy [Log output](../log_output/README.md) in the same namespace. The two apps share [one Ingress](../log_output/manifests/ingress.yaml).

From `ping_pong/`, run the following commands in the same shell.

```sh
docker build -t dwk-ping-pong:1.9 .
k3d image import dwk-ping-pong:1.9 -c dwk-helsinki
kubectl apply -f manifests/
kubectl apply -f ../log_output/manifests/ingress.yaml
kubectl rollout status deployment/ping-pong
```

Open [the counter](http://127.0.0.1:8081/pingpong) in a browser. The first request returns `pong 0`. Refresh to see `pong 1`. Each GET to `/pingpong` increments the in-memory counter. Replacing the Pod resets it.

Check [Log output](http://127.0.0.1:8081/status) on the same port. Requests to `/status` do not affect the counter.
