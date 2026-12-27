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

Look for `Server started in port 3000`. The app runs inside the cluster. Test it from inside its own Pod.

```sh
kubectl exec deployment/todo-app -- node -e 'fetch("http://127.0.0.1:" + process.env.PORT).then(r => r.text()).then(console.log)'
```

The response should say `Todo app`.

The [Deployment](manifests/deployment.yaml) sets `PORT` for the process. The `containerPort` field documents where the process listens inside the Pod. It does not expose a port on your Mac.
