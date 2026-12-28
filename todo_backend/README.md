# Todo backend

After [starting the cluster](../README.md#local-cluster), run these commands from `todo_backend/`.

Create the database password once per namespace. Reuse the same Secret while the volume exists.

```sh
kubectl apply -f ../namespaces/project.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n project create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n project apply --validate=strict -f ../postgres/postgres.yaml
kubectl -n project rollout status statefulset/postgres --timeout=120s
```

The [PostgreSQL StatefulSet](../postgres/postgres.yaml) runs one replica in `project`. Its headless Service is named `postgres`. The client reads connection settings from the `postgres-client` ConfigMap and the password from the `postgres-password` Secret.

Deploy the application.

```sh
docker build -t dwk-todo-backend:2.8 .
k3d image import dwk-todo-backend:2.8 -c dwk-helsinki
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

POST returns the new todo with HTTP 201. GET returns the list as a JSON array. Each todo has a nonblank `text` field of up to 140 characters. PostgreSQL assigns each todo an ID. The backend returns the list in ID order.

Replace the backend and database Pods, then confirm that the same todos are listed.

```sh
kubectl -n project rollout restart deployment/todo-backend
kubectl -n project rollout status deployment/todo-backend
kubectl -n project rollout restart statefulset/postgres
kubectl -n project rollout status statefulset/postgres
curl -i http://127.0.0.1:8081/todos
```
