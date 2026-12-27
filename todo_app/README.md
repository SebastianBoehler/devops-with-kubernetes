# Todo app

The list starts with three sample todos. Type up to 140 characters and press **Send** or Enter to add a todo. Select a checkbox to mark it done. Changes stay in the current page and reset on reload.

The page displays a random photo from Lorem Picsum. The server caches it on a [persistent volume](manifests/photo-claim.yaml) provisioned by k3s. The first request after ten minutes fetches a new photo.

After [starting the cluster](../README.md#local-cluster), run these commands from `todo_app/`.

```sh
docker build -t dwk-todo-app:1.13 .
k3d image import dwk-todo-app:1.13 -c dwk-helsinki
kubectl apply -f manifests/
kubectl rollout status deployment/todo-app
kubectl logs deployment/todo-app
```

The [Deployment](manifests/deployment.yaml) sets `PORT=3000`. The [Ingress](manifests/ingress.yaml) routes `/` and `/photo.jpg` to this application.

Open [My todos](http://127.0.0.1:8081/). The Pod needs internet access to fetch a new photo. To check persistence, reload the page, then replace the Pod.

```sh
kubectl rollout restart deployment/todo-app
kubectl rollout status deployment/todo-app
```

Reload within ten minutes of the first request. The photo should stay the same.
