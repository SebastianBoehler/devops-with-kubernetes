# 4.6 Todo broadcaster

The [backend](../todo_backend/) publishes a saved todo to `todos.created` or `todos.updated` on [NATS](../todo_backend/manifests/nats.yaml). All six broadcaster replicas subscribe to `todos.*` in the same `broadcaster` queue group. NATS chooses one subscriber per event.

With `LOG_ONLY=true`, the staging subscriber prints each message and skips the HTTP request. Staging has no webhook Secret.

In production the subscriber sends an HTTP POST to the generic webhook configured by `WEBHOOK_URL`. The receiver must accept JSON and return a 2xx response. A completed todo produces a payload like this.

```json
{"user":"bot","message":"Todo #12 completed: Return library books"}
```

Delivery is best effort. A failed webhook request is logged and skipped. The broadcaster never retries a POST, so a lost response cannot cause a second delivery.

## Run locally

Deploy the [Todo backend](../todo_backend/) and [Todo app](../todo_app/#local-cluster) first. Export `WEBHOOK_URL` in the same shell. Use a receiver reachable from the cluster that you control, since notifications include the todo text. Keep the URL out of Git.

Run these commands from the repository root.

```sh
docker build -t dwk-broadcaster:4.6 broadcaster
k3d image import dwk-broadcaster:4.6 -c dwk-helsinki
bash broadcaster/webhook.sh project
kubectl apply -f broadcaster/manifests/
kubectl -n project rollout status deployment/broadcaster
kubectl -n project get pods -l app=broadcaster
kubectl -n project logs -l app=broadcaster --prefix --max-log-requests=6
```

Wait for six `Subscribed to todos.*` lines. If you change the webhook URL, rerun the Secret script and restart the deployment with `kubectl -n project rollout restart deployment/broadcaster`.

## Check delivery

In [My todos](http://127.0.0.1:8081/), create a todo, check it and uncheck it. Expect three messages for that ID, one each for creation, completion and reopening. Reloading the page and sending the same `done` value again should produce no messages.

During the local test, six replicas delivered 120 notifications for 40 todos created, completed and reopened. The receiver ran outside Kubernetes. Repeating the completion request for each todo produced no duplicates.
