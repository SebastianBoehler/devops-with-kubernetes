# Todo backend

After [starting the cluster](../README.md#local-cluster), run these commands from `todo_backend/`.

```sh
docker build -t dwk-todo-backend:2.6 .
k3d image import dwk-todo-backend:2.6 -c dwk-helsinki
kubectl apply -f ../namespaces/project.yaml
kubectl apply -f ../config/project.yaml
kubectl apply -f manifests/
kubectl -n project rollout status deployment/todo-backend
```

The [ConfigMap](../config/project.yaml) gives both apps the same `TODOS_PATH` and `TODO_MAX_LENGTH`. The [Deployment](manifests/deployment.yaml) sets the listening port and the limit on the JSON request length.

Deploy the [Todo app](../todo_app/) in the same namespace. Its Ingress sends `/todos` requests to this Service.

```sh
curl -i -H 'Content-Type: application/json' -d '{"text":"Return library books"}' http://127.0.0.1:8081/todos
curl -i http://127.0.0.1:8081/todos
```

POST returns the new todo with HTTP 201. GET returns the list as a JSON array. Each todo has a nonblank `text` field of up to 140 characters. One Pod keeps the list in memory, so replacing it clears the list.
