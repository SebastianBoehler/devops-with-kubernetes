# Todo app

Type up to 140 characters and press **Send** or Enter. Reload to fetch the list from the [Todo backend](../todo_backend/). PostgreSQL keeps the todos across backend restarts. Checkbox selections are local to the page.

The page displays a random photo from Lorem Picsum. The server caches it on a [persistent volume](manifests/photo-claim.yaml) provisioned by the cluster. The first request after ten minutes fetches a new photo.

## GKE

Follow the [GKE setup](../README.md#gke-setup) and run these commands from the repository root. Create the namespace and database Secret once. Keep the same password for the lifetime of the database volume.

```sh
kubectl apply -f namespaces/project.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n project create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
```

Build and push all three images to the same repository.

```sh
export TAG=3.5
for app in todo_app todo_backend todo_job; do
  image="$REGISTRY/dwk-${app//_/-}:$TAG"
  docker build --platform linux/amd64 -t "$image" "$app"
  docker push "$image"
done
bash todo_app/gke/deploy.sh
```

The [deploy script](gke/deploy.sh) renders the [root Kustomization](../kustomization.yaml), substitutes the registry and tag, applies the resources and waits for the workloads. The photo volume uses the default storage class. The frontend uses `Recreate` so the previous Pod releases the disk before its replacement starts.

The [Gateway](gke/gateway.yaml) sends `/` and `/photo.jpg` to the frontend and `/todos` to the backend. The backend health check uses `/todos`. Allow a few minutes for routing to take effect.

```sh
kubectl -n project wait --for=condition=Programmed gateway/todo --timeout=10m
ip=$(kubectl -n project get gateway todo -o jsonpath='{.status.addresses[0].value}')
curl -fsS "http://$ip/todos"
```

Open the root URL in a browser, add a todo and reload. Check the photo and the saved item. The [hourly job](../todo_job/) adds a Wikipedia reading task. To end the lab, delete the HTTPRoute and Gateway before deleting the cluster. Check for remaining load balancers, disks and images.

## Local cluster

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

Keep the [Ingress](manifests/ingress.yaml) paths and [Service](manifests/service.yaml) target port in sync with those settings. After changing the ConfigMap, apply it and restart both Deployments to reload their environment variables.

Open [My todos](http://127.0.0.1:8081/). The Pod needs internet access to fetch a new photo. To check persistence, reload the page, then replace the Pod.

```sh
kubectl -n project rollout restart deployment/todo-app
kubectl -n project rollout status deployment/todo-app
```

Reload within ten minutes of the first request. The photo should stay the same.
