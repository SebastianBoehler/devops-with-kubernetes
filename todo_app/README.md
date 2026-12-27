# Todo app

This HTTP server reads `PORT` at startup. The image sets it to `3000`. To run directly with Node.js 22, use `PORT=8080 node index.mjs`.

After [starting the cluster](../README.md#local-cluster), run these commands from `todo_app/`.

```sh
docker build -t dwk-todo-app:1.2 .
k3d image import dwk-todo-app:1.2 -c dwk-helsinki
kubectl apply -f manifests/deployment.yaml
kubectl rollout status deployment/todo-app
kubectl logs deployment/todo-app
```

Look for `Server started in port 3000`. The [Deployment](manifests/deployment.yaml) sets `PORT` inside the Pod.

## Check the app in a browser

Run the following command in the same shell and leave it running.

```sh
kubectl port-forward --address 127.0.0.1 deployment/todo-app 8080:3000
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/). The browser sends `GET /` to local port 8080. kubectl forwards it to port 3000 on a Pod selected by the Deployment. You should see `Todo app`.

Press Ctrl-C to stop forwarding. The Pod keeps running.
