# Log output

The process creates a UUID once at startup and keeps it in memory. Every five seconds it prints the current UTC time with that ID.

After [starting the cluster](../README.md#local-cluster), run these commands from `log_output/`.

```sh
docker build -t dwk-log-output:1.1 .
k3d image import dwk-log-output:1.1 -c dwk-helsinki
kubectl create deployment log-output --image=dwk-log-output:1.1
kubectl rollout status deployment/log-output
kubectl logs -f deployment/log-output
```

Watch two lines. The timestamp changes and the ID stays the same. Press Ctrl-C to stop following the logs. The deployment keeps running.
