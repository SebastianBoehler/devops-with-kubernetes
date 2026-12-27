# Log output

The writer creates a UUID at startup and replaces `/status/current.txt` every five seconds. The reader serves that file from the same Pod through a read-only mount of the shared `emptyDir`.

Set up the [shared volume](../README.md#shared-counter-storage) and deploy [Ping-pong](../ping_pong/). Then run these commands from `log_output/`.

```sh
docker build -t dwk-log-output:1.11 .
k3d image import dwk-log-output:1.11 -c dwk-helsinki
kubectl apply -f manifests/
kubectl rollout status deployment/log-output
kubectl logs -f deployment/log-output -c writer
```

Watch two lines. The timestamp changes and the ID stays the same. Press Ctrl-C to stop following the logs. The deployment keeps running.

## Check the status endpoint

Open [http://127.0.0.1:8081/status](http://127.0.0.1:8081/status). The [Ingress](manifests/ingress.yaml) routes this path to the [Service](manifests/service.yaml). Compare the line with the writer logs. It changes every five seconds, independently of page refreshes.

The second line reads the request count from the persistent volume. Visit [/pingpong](http://127.0.0.1:8081/pingpong), then refresh `/status` to see the increment.

## Replace the Pod

The [Deployment](manifests/deployment.yaml) asks Kubernetes to maintain one replica. Restart it and wait for the previous Pod to disappear so you follow the new process.

```sh
old_pod=$(kubectl get pods -l app=log-output -o name)
kubectl rollout restart deployment/log-output
kubectl rollout status deployment/log-output
kubectl wait --for=delete "$old_pod" --timeout=90s
kubectl logs -f deployment/log-output -c writer
```

Compare the UUID before and after the restart. The replacement Pod has a fresh `emptyDir` and the writer generates a new UUID. The persistent request count stays the same.
