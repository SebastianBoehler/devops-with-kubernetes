# Todo app

Type up to 140 characters and press **Send** or Enter. Reload to fetch the list from the [Todo backend](../todo_backend/). Todos survive page reloads until the backend restarts. Checkbox selections are local to the page.

The page displays a random photo from Lorem Picsum. The server caches it on a [persistent volume](manifests/photo-claim.yaml) provisioned by k3s. The first request after ten minutes fetches a new photo.

Start the [local cluster](../README.md#local-cluster) and deploy the [Todo backend](../todo_backend/) first. Run these commands from `todo_app/`.

```sh
docker build -t dwk-todo-app:2.6 .
k3d image import dwk-todo-app:2.6 -c dwk-helsinki
kubectl apply -f ../namespaces/project.yaml
kubectl apply -f ../config/project.yaml
kubectl apply -f manifests/
kubectl -n project rollout status deployment/todo-app
kubectl -n project logs deployment/todo-app
```

The [ConfigMap](../config/project.yaml) sets the todos path and length limit for both apps. The [Deployment](manifests/deployment.yaml) sets the port, photo path, source URL, cache file, cache lifetime and download timeout. The server fills in the form action, input limit and image path when it starts.

Keep the [Ingress](manifests/ingress.yaml) paths and [Service](manifests/service.yaml) target port in sync with those settings. After changing the ConfigMap, apply it and restart both Deployments to reload their environment variables. Restarting the backend clears its in-memory todos.

Open [My todos](http://127.0.0.1:8081/). The Pod needs internet access to fetch a new photo. To check persistence, reload the page, then replace the Pod.

```sh
kubectl -n project rollout restart deployment/todo-app
kubectl -n project rollout status deployment/todo-app
```

Reload within ten minutes of the first request. The photo should stay the same.
