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

## Check the Ingress

Open [http://127.0.0.1:8081/](http://127.0.0.1:8081/). You should see `Todo app`.

The [Ingress](manifests/ingress.yaml) matches only `/`. It forwards requests to port 80 of the [ClusterIP Service](manifests/service.yaml), which sends them to port 3000 on the Pod.
