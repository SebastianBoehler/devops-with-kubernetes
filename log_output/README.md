# Log output

The process creates a UUID once at startup and keeps it in memory. Every five seconds it prints the current UTC time with that ID.

After [starting the cluster](../README.md#local-cluster), run these commands from `log_output/`.

```sh
docker build -t dwk-log-output:1.7 .
k3d image import dwk-log-output:1.7 -c dwk-helsinki
kubectl apply -f manifests/
kubectl rollout status deployment/log-output
kubectl logs -f deployment/log-output
```

Watch two lines. The timestamp changes and the ID stays the same. Press Ctrl-C to stop following the logs. The deployment keeps running.

## Check the status endpoint

Open [http://127.0.0.1:8081/status](http://127.0.0.1:8081/status). The [Ingress](manifests/ingress.yaml) routes this path to the [Service](manifests/service.yaml). Refresh to get a new timestamp. The UUID should match the logs.

The same Ingress also routes `/pingpong` to the [ping-pong application](../ping_pong/README.md) once you deploy it.

## Replace the Pod

The [Deployment](manifests/deployment.yaml) asks Kubernetes to maintain one replica. Restart it and wait for the previous Pod to disappear so you follow the new process.

```sh
old_pod=$(kubectl get pods -l app=log-output -o name)
kubectl rollout restart deployment/log-output
kubectl rollout status deployment/log-output
kubectl wait --for=delete "$old_pod" --timeout=90s
kubectl logs -f deployment/log-output
```

Compare the UUID before and after the restart. The new process generates its own ID because the old one lived only in memory.
