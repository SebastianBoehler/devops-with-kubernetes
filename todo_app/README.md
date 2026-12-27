# Todo app

This HTTP server reads `PORT` at startup. The image sets it to `3000`. To run directly with Node.js 22, use `PORT=8080 node index.mjs`.

After [starting the cluster](../README.md#local-cluster), run these commands from `todo_app/`.

```sh
docker build -t dwk-todo-app:1.2 .
k3d image import dwk-todo-app:1.2 -c dwk-helsinki
kubectl apply -f manifests/
kubectl rollout status deployment/todo-app
kubectl logs deployment/todo-app
```

Look for `Server started in port 3000`. The [Deployment](manifests/deployment.yaml) sets `PORT` inside the Pod.

## Check the NodePort Service

Open [http://127.0.0.1:8082/](http://127.0.0.1:8082/). You should see `Todo app` without running `kubectl port-forward`.

k3d maps local port 8082 to port 30080 on the first agent. The [Service](manifests/service.yaml) selects Pods with the label `app: todo-app` and sends traffic to port 3000.
