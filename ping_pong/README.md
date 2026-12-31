# Ping-pong

## 5.7 Serverless Ping-pong

Use a fresh cluster with [Knative Serving and Kourier](../knative/). Follow the installation through the Magic DNS job. Run the following from the repository root with the same kubeconfig. The [overlay](knative/kustomization.yaml) replaces the regular Ping-pong Deployment and Service with a [Knative Service](knative/service.yaml). It uses the unchanged Ping-pong image built from the 5.6 commit.

```sh
CLUSTER=dwk-knative
test "$(kubectl config current-context)" = "k3d-$CLUSTER"
docker build -t dwk-log-output:5.7 log_output
k3d image import -c "$CLUSTER" dwk-log-output:5.7
kubectl apply -f namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises apply -f postgres/postgres.yaml
kubectl -n exercises rollout status statefulset/postgres --timeout=200s
kubectl kustomize ping_pong/knative --load-restrictor LoadRestrictionsNone | kubectl apply -f -
kubectl -n exercises wait --for=condition=Ready ksvc/ping-pong --timeout=4m
kubectl -n exercises rollout status deployment/log-output
kubectl -n exercises port-forward svc/log-output 8083:80
```

[Log output](../log_output/index.mjs) reads `http://ping-pong.exercises.svc.cluster.local/count`. Kourier routes by hostname. The reader probes its own `/` endpoint so idle probes let Ping-pong scale to zero. Knative checks `/count` because `/` increments the counter.

In another terminal, send two requests through Kourier and leave the service idle. Close any clients polling the status endpoint.

```sh
host=$(kubectl -n exercises get ksvc ping-pong -o jsonpath='{.status.url}' | cut -d/ -f3)
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
curl -fsS http://127.0.0.1:8083/status
kubectl -n exercises wait --for=delete pod -l serving.knative.dev/service=ping-pong --timeout=4m
kubectl -n exercises get revision,pods
curl -fsS http://127.0.0.1:8083/status
kubectl -n exercises get revision,pods
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
```

With a fresh database the responses were `pong 0` and `pong 1`. After the revision reached zero replicas, reading `/status` started a new pod and still returned `Ping / Pongs: 2`. The next ping returned `pong 2`. PostgreSQL stores the counter independently of the revision.

Stop the port forward and remove the test cluster with `k3d cluster delete dwk-knative`.

## GKE

Follow the [GKE setup](../README.md#gke-setup). From the repository root, initialize PostgreSQL once per namespace. Reuse the same Secret and volume for subsequent deployments.

```sh
kubectl apply -f namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises apply --validate=strict -f postgres/postgres.yaml
kubectl -n exercises rollout status statefulset/postgres --timeout=120s
```

When upgrading from 3.2, delete the old Ingress first with `kubectl -n exercises delete ingress log-output`. Wait for its load balancer to disappear before applying the new Services.

The [health check](gke/healthcheck.yaml) reads `/count` on port 3000 because a request to `/` increments the counter. If upgrading a live 3.3 Gateway, apply this policy first and wait for the load balancer to probe `/count` before updating the image.

Build for the x86 GKE node and apply the [GKE configuration](kustomization.yaml). PostgreSQL uses the cluster's default storage class.

```sh
docker build --platform linux/amd64 -t "$REGISTRY/dwk-ping-pong:4.1" ping_pong
docker push "$REGISTRY/dwk-ping-pong:4.1"
kubectl kustomize ping_pong | sed "s|REGISTRY/|$REGISTRY/|g" | kubectl apply -f -
kubectl -n exercises rollout status deployment/ping-pong
```

Deploy [Log output](../log_output/) to install the shared Gateway and [HTTPRoute](../log_output/gke/httproute.yaml). Clients request `/pingpong`. The Gateway rewrites the path to `/` before forwarding the request. The application has no `/pingpong` handler.

To check the backend directly, run `kubectl -n exercises port-forward service/ping-pong 8084:80`. In another terminal, `curl -i http://127.0.0.1:8084/pingpong` should return 404 and `curl http://127.0.0.1:8084/` should return `pong N`.

## Local cluster

Start the [local cluster](../README.md#local-cluster). Run these commands from `ping_pong/`.

Create the database password once per namespace. Reuse the same Secret while the volume exists.

```sh
kubectl apply -f ../namespaces/exercises.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n exercises create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
kubectl -n exercises apply --validate=strict -f ../postgres/postgres.yaml
kubectl -n exercises rollout status statefulset/postgres --timeout=120s
```

The [PostgreSQL StatefulSet](../postgres/postgres.yaml) runs one replica in `exercises`. Its headless Service is named `postgres`. The client reads connection settings from the `postgres-client` ConfigMap and the password from the `postgres-password` Secret.

Deploy the application.

```sh
docker build -t dwk-ping-pong:4.1 .
k3d image import dwk-ping-pong:4.1 -c dwk-helsinki
kubectl apply -f manifests/
kubectl -n exercises rollout status deployment/ping-pong
```

Deploy [Log output](../log_output/) in the same namespace. In separate terminals, run `kubectl -n exercises port-forward service/ping-pong 8084:80` and `kubectl -n exercises port-forward service/log-output 8083:80`. With an empty database, the first [ping](http://127.0.0.1:8084/) returns `pong 0`. The [status page](http://127.0.0.1:8083/status) then shows `Ping / Pongs: 1`.

Only `GET /` increments the counter. Log output reads it from `GET http://ping-pong.exercises.svc.cluster.local/count` inside the cluster. A single SQL update increments the counter and returns its previous value.

Check `/status` before and after replacing the Pods. The count should stay the same.

```sh
kubectl -n exercises rollout restart deployment/ping-pong
kubectl -n exercises rollout status deployment/ping-pong
kubectl -n exercises rollout restart statefulset/postgres
kubectl -n exercises rollout status statefulset/postgres
```

## 4.4 Canary rollout

Start [Ping-pong locally](#local-cluster) and install [Prometheus](../prometheus/) in the same cluster. Run the following commands from `ping_pong/`. The second image tag points to the same build so only the rollout configuration changes.

```sh
kubectl create namespace argo-rollouts
kubectl apply --server-side -n argo-rollouts -f https://github.com/argoproj/argo-rollouts/releases/download/v1.11.0/install.yaml
kubectl -n argo-rollouts rollout status deployment/argo-rollouts
docker tag dwk-ping-pong:4.1 dwk-ping-pong:4.4
k3d image import dwk-ping-pong:4.4 -c dwk-helsinki
kubectl apply -f canary/
kubectl -n exercises wait --for=jsonpath='{.status.phase}'=Healthy rollout/ping-pong --timeout=90s
```

The [Rollout](canary/rollout.yaml) takes its Pod template from the Deployment and scales the Deployment to zero after the initial rollout. On each update, one of the two replicas runs the new image while the [AnalysisTemplate](canary/analysis-template.yaml) checks CPU usage.

Prometheus sums the five-minute CPU rates of all named workload containers in `exercises`, including PostgreSQL. The query skips Pod sandboxes and aggregate cgroups. Argo checks immediately and every 30 seconds for five minutes. All 11 readings must be at most 0.5 CPU cores. An empty result or a single reading over the limit fails the analysis.

### Reject an update

Wait for at least two Prometheus scrapes. Check that the [CPU query](canary/analysis-template.yaml) returns a positive value in [Prometheus](http://127.0.0.1:9090/query). Temporarily set the limit to zero in the cluster.

```sh
sed 's/<= 0.5/<= 0/' canary/analysis-template.yaml | kubectl apply -f -
kubectl -n exercises set image deployment/ping-pong ping-pong=dwk-ping-pong:4.4
kubectl -n exercises wait --for=jsonpath='{.status.phase}'=Degraded rollout/ping-pong --timeout=120s
kubectl -n exercises get analysisruns
kubectl -n exercises get rs -l app=ping-pong -o wide
```

The AnalysisRun should show `Failed`. Once rollback completes, the two ready replicas should use `4.1` and the `4.4` ReplicaSet should have zero replicas.

### Promote the same update

Reset the Deployment template to the stable tag, restore the original limit and retry.

```sh
kubectl -n exercises set image deployment/ping-pong ping-pong=dwk-ping-pong:4.1
kubectl -n exercises wait --for=jsonpath='{.status.phase}'=Healthy rollout/ping-pong --timeout=90s
kubectl apply -f canary/analysis-template.yaml
kubectl -n exercises set image deployment/ping-pong ping-pong=dwk-ping-pong:4.4
kubectl -n exercises wait --for=jsonpath='{.status.phase}'=Progressing rollout/ping-pong --timeout=60s
kubectl -n exercises wait --for=jsonpath='{.status.phase}'=Healthy rollout/ping-pong --timeout=420s
kubectl -n exercises get analysisruns
kubectl -n exercises get rs -l app=ping-pong -o wide
```

With CPU usage below the limit, the new AnalysisRun should show `Successful` and both replicas should run `4.4`.
