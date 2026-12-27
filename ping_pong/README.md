# Ping-pong

Start the [local cluster](../README.md#local-cluster) and prepare the [shared counter storage](../README.md#shared-counter-storage). Run these commands from `ping_pong/`.

```sh
docker build -t dwk-ping-pong:1.11 .
k3d image import dwk-ping-pong:1.11 -c dwk-helsinki
kubectl apply -f manifests/
kubectl rollout status deployment/ping-pong
```

Deploy [Log output](../log_output/) to install the shared Ingress. On a new volume, the first [request](http://127.0.0.1:8081/pingpong) returns `pong 0` and [the status page](http://127.0.0.1:8081/status) shows `Ping / Pongs: 1`.

The Deployment replaces the old Pod before starting the next one so only one process writes to the file. Restart the Pod and check that the next request returns `pong 1`.

```sh
kubectl rollout restart deployment/ping-pong
kubectl rollout status deployment/ping-pong
```
