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

Deploy the application and its [NATS server](manifests/nats.yaml). Each project namespace has its own broker.

```sh
docker build -t dwk-todo-backend:4.6 .
k3d image import dwk-todo-backend:4.6 -c dwk-helsinki
kubectl apply -f ../config/project.yaml
kubectl apply -f manifests/
kubectl -n project rollout status deployment/nats
kubectl -n project rollout status deployment/todo-backend
```

The [ConfigMap](../config/project.yaml) gives both apps the same `TODOS_PATH` and `TODO_MAX_LENGTH`. The [Deployment](manifests/deployment.yaml) sets the listening port and the limit on the JSON request length.

Deploy the [Todo app](../todo_app/) in the same namespace. Its local Ingress sends `/todos` and the [restart test](../todo_app/#42-readiness-and-liveness) to this Service.

```sh
curl -i -H 'Content-Type: application/json' -d '{"text":"Return library books"}' http://127.0.0.1:8081/todos
curl -i http://127.0.0.1:8081/todos
```

POST returns the new todo with HTTP 201. GET returns the list as a JSON array. Each todo has a nonblank `text` field of up to 140 characters. PostgreSQL assigns each todo an ID. The backend returns the list in ID order. Existing rows start with `done` set to `false` when the backend adds the column.

Use an ID from the list to mark a todo done. Send `false` to reopen it.

```sh
id=$(curl -fsS http://127.0.0.1:8081/todos | jq -r '.[-1].id')
curl -i -X PUT -H 'Content-Type: application/json' -d '{"done":true}' "http://127.0.0.1:8081/todos/$id"
```

The response contains the updated todo. A missing ID returns HTTP 404. A non-boolean `done` returns HTTP 400. The backend publishes saved todos to `todos.created` and completion changes to `todos.updated`. Repeating the same state produces no event. Deploy the [broadcaster](../broadcaster/) to deliver notifications.

Replace the backend and database Pods, then confirm that the same todos are listed.

```sh
kubectl -n project rollout restart deployment/todo-backend
kubectl -n project rollout status deployment/todo-backend
kubectl -n project rollout restart statefulset/postgres
kubectl -n project rollout status statefulset/postgres
curl -i http://127.0.0.1:8081/todos
```

## Check rejected todos in Grafana

The backend writes one JSON line per request to the todos endpoint. Each POST with a text field logs that text, including rejected entries. Use non-sensitive test data.

With the [course monitoring stack](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/monitoring) running, send 141 characters directly to the backend through the Ingress.

```sh
text=$(printf '%0141d' 0)
curl -i -H 'Content-Type: application/json' -d "{\"text\":\"$text\"}" http://127.0.0.1:8081/todos
```

Expect HTTP 400. The rejected todo should be absent from the list. In Grafana, open **Explore**, select **Loki** and run this query in **Code** mode.

```logql
{namespace="project", container="todo-backend"} | json | method="POST" | status="400"
```

The log line shows the rejected text and the validation error. Remove the status filter to include successful submissions.
