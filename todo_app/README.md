# Todo app

Type up to 140 characters and press **Send** or Enter. Reload to fetch the list from the [Todo backend](../todo_backend/). PostgreSQL keeps the todos across backend restarts. Check a todo to mark it done or uncheck it to reopen it. The page sends `PUT /todos/<id>` with a boolean `done` field. Reload to verify the saved state.

For notifications, deploy the [broadcaster](../broadcaster/) after the backend. It forwards changes through NATS to a generic webhook.

The page displays a random photo from Lorem Picsum. The server caches it on a [persistent volume](manifests/photo-claim.yaml) provisioned by the cluster. The first request after ten minutes fetches a new photo.

## 4.9 GitOps environments

The [workflow](../.github/workflows/gitops.yaml) publishes images tagged with the source commit. The two Kustomize overlays share a [base](../gitops/todo/base/kustomization.yaml). Each namespace has its own PostgreSQL database, photo cache, Wikipedia job and NATS server.

| Push | Namespace | Address | Notifications | Backup |
| --- | --- | --- | --- | --- |
| `main` | [staging](../gitops/todo/staging/kustomization.yaml) | [staging.localhost](http://staging.localhost:8081/) | Logs only | None |
| Git tag | [production](../gitops/todo/production/kustomization.yaml) | [production.localhost](http://production.localhost:8081/) | Webhook | Daily at 02:00 UTC |

Follow the [GitOps setup](../gitops/) on a fresh cluster. Prepare both namespaces, first with `NS=staging` and then with `NS=production`. Export `WEBHOOK_URL` for a receiver you control. Run from the repository root after the first main and tag builds succeed.

```sh
bash broadcaster/webhook.sh production
kubectl apply -f gitops/todo/staging/application.yaml -f gitops/todo/production/application.yaml
kubectl -n production wait --for=create cronjob/todo-backup --timeout=5m
kubectl -n production rollout status statefulset/postgres --timeout=3m
kubectl -n production rollout status deployment/todo-backend --timeout=3m
job=backup-$(date +%s)
kubectl -n production create job "$job" --from=cronjob/todo-backup
kubectl -n production wait --for=condition=complete "job/$job" --timeout=3m
kubectl -n argocd get applications --watch
```

The first backup binds its volume on k3d. When both applications are healthy, press Ctrl-C. Add a different todo at each address. Each list should show only its own items. Look for the staging message in the logs and the production message at the webhook.

```sh
kubectl -n staging logs -l app=broadcaster --prefix --max-log-requests=6
kubectl -n staging get cronjobs
kubectl -n production get cronjobs
```

The [k3d backup job](../gitops/todo/production/backup.yaml) replaces the last dump on a dedicated volume after reading the new archive's table of contents. Deleting the cluster removes this local backup. The GKE procedure below stores backups outside the cluster.

## GKE

Follow the [GKE setup](../README.md#gke-setup) and run these commands from the repository root. Create the namespace and database Secret once. Keep the same password for the lifetime of the database volume.

```sh
kubectl apply -f namespaces/project.yaml
openssl rand -hex 32 | tr -d '\n' | kubectl -n project create secret generic postgres-password --from-file=PGPASSWORD=/dev/stdin
```

Export `WEBHOOK_URL` in your shell with the address of the generic [webhook](../broadcaster/). The deploy script stores it in the target namespace as a Secret. Build and push all four images to the same repository.

```sh
export BRANCH=main
export TAG=$(git rev-parse HEAD)
bash todo_app/gke/build.sh
bash todo_app/gke/deploy.sh
```

The [deploy script](gke/deploy.sh) renders the [root Kustomization](../kustomization.yaml), substitutes the registry and tag, applies the resources and waits for the workloads. The photo volume uses the default storage class. The frontend uses `Recreate` so the previous Pod releases the disk before its replacement starts.

The [Gateway](gke/gateway.yaml) sends `/` and `/photo.jpg` to the frontend and the `/todos` path prefix to the backend. The backend health check uses `/readyz`. Allow a few minutes for routing to take effect.

```sh
kubectl -n project wait --for=condition=Programmed gateway/todo --timeout=10m
ip=$(kubectl -n project get gateway todo -o jsonpath='{.status.addresses[0].value}')
curl -fsS "http://$ip/todos"
```

Open the root URL in a browser, add a todo and reload. Check the photo and the saved item. The [hourly job](../todo_job/) adds a Wikipedia reading task. To end the lab, delete the HTTPRoute and Gateway before deleting the cluster. Check for remaining load balancers, disks and images.

## Optional GKE deployment for Chapter 4

Keep `GKE_DEPLOY_ENABLED` unset for GitOps. The [GKE workflow](../.github/workflows/deploy.yaml) builds and deploys all four images on branch pushes when `GKE_DEPLOY_ENABLED` is `true`. Each image uses the commit SHA as its tag. Tags and branch deletions skip deployment.

`main` uses `project`. A branch such as `demo` gets `todo-demo` with its own Gateway, database password and disks. Use valid Kubernetes namespace names for branches. [Long names](gke/branch.sh) over 58 characters use a hash to fit the namespace limit. Repeated pushes reuse the branch's password and storage.

1. Complete the GKE setup above through creation of the database Secret. Use a dedicated lab cluster because the deployer can create namespaces and manage workloads across the cluster. Keep the `dwk` repository in the cluster's region.
2. Configure [Workload Identity Federation](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account) for this repository, the `gke` environment and the deployment workflow on trusted branch pushes. Also allow the deletion workflow on the default branch for `delete` events. Give the service account Cluster Viewer on the project and Artifact Registry Writer on the repository.
3. Set `SERVICE_ACCOUNT` to the deployer's email. As the cluster administrator, grant the [cluster role](gke/deployer.yaml) once.

```sh
kubectl apply -f todo_app/gke/deployer.yaml
kubectl create clusterrolebinding todo-deployer --clusterrole=todo-deployer --user="$SERVICE_ACCOUNT"
```

4. Allow `main` and trusted preview branches in the GitHub environment `gke`. Set its secrets `GKE_PROJECT`, `GKE_ZONE`, `GKE_CLUSTER`, `SERVICE_ACCOUNT`, `WEBHOOK_URL` and `WORKLOAD_IDENTITY_PROVIDER`. The provider value is its full resource name. Trusted previews use the same webhook as the main branch.
5. Enable the repository variable. Push to `main` and a test branch. Check both addresses with `kubectl get gateways -A`. Add a todo in one environment and verify it only appears there. Delete the test branch while deployment is still enabled.

The [cleanup workflow](../.github/workflows/delete.yaml) runs from `main`. It checks the namespace's `todo-branch` label, removes the route and Gateway, then deletes the preview namespace including its volume claims. Check `kubectl get namespaces` and confirm that the main app still serves its todos. Remove the repository variable before tearing down the lab.

## 3.9 DBaaS vs DIY

For this lab I would keep the [PostgreSQL StatefulSet](../postgres/postgres.yaml). The cluster already runs the app and each preview can create its own small database. For a production service with a small team, I would choose Cloud SQL to reduce maintenance work and simplify recovery.

| Decision | Cloud SQL for PostgreSQL | PostgreSQL on GKE |
| --- | --- | --- |
| Setup | Choose a region, instance size, availability and backup settings. Configure the database user, network path and authentication from GKE. Google provisions the server. | Deploy a Service, StatefulSet, credentials and a disk claim. Check that the Pod can mount the disk and that the backend can connect. |
| Initial and ongoing cost | The instance starts billing when it runs. For example, at [Google's listed shared-core rate](https://cloud.google.com/sql/pricing) of $0.0105/hour, 24 hours of `db-f1-micro` compute costs $0.252 before storage, backups and networking. This size has no SLA. | With spare node capacity the lab needs no extra VM. Each database still uses a 1 GiB disk and consumes CPU and memory. More previews can force another node. Budget for backup storage, operations and administrator time. |
| Maintenance and downtime | Google handles [routine maintenance](https://cloud.google.com/sql/docs/postgres/maintenance). We still plan for restarts, test major upgrades, monitor queries and choose whether to pay for regional failover. | We patch the image, migrate data on major upgrades, monitor disk space and handle failures. Restarting our single Pod can reuse the disk, but a zonal outage can leave it unavailable. |
| Backup and recovery | Configure [automated backups](https://cloud.google.com/sql/docs/postgres/backup-recovery/backups) and retention. With point-in-time recovery enabled, restore to a new instance just before a bad change, verify it and reconnect the app. | Schedule [pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html), store archives outside the cluster, monitor failures and test `pg_restore`. A daily dump can lose almost a day of changes. Point-in-time recovery also requires a physical base backup and archived write-ahead logs. |

The disk survives Pod replacement, but deleting the claim can delete the disk. If someone deletes a todo by mistake, the disk also records that deletion. Either way, recovery needs a separate copy.

## 3.10 Daily PostgreSQL backup

The [CronJob](gke/backup.yaml) runs at 02:00 UTC every day. The PostgreSQL 17 init container writes a custom-format dump to an `emptyDir`. Only after the dump succeeds does the upload container copy it to Cloud Storage. It mounts the archive read-only and has no database password. Each upload uses a UTC timestamp and a generation precondition to prevent overwrites.

Install the backup once in `project`, separately from preview deployments. Start with the running Todo database above. Enable [Workload Identity Federation for GKE](https://cloud.google.com/kubernetes-engine/docs/how-to/workload-identity) on the cluster and the GKE metadata server on the node pool. Use a new, globally unique bucket name in `BUCKET`, without `gs://`. Run from the repository root with `PROJECT_ID` and `REGION` set.

```sh
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
gcloud storage buckets create "gs://$BUCKET" --project="$PROJECT_ID" --location="$REGION" \
  --uniform-bucket-level-access --public-access-prevention
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" \
  --member="principal://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$PROJECT_ID.svc.id.goog/subject/ns/project/sa/todo-backup" \
  --role=roles/storage.objectCreator
kubectl -n project create configmap todo-backup --from-literal=bucket="$BUCKET"
kubectl apply -f todo_app/gke/backup.yaml
```

The service account can create objects in this bucket. Use your own authorized account to list and download them. Add a todo, then trigger a run without waiting for the schedule.

```sh
job="backup-check-$(date +%s)"
kubectl -n project create job --from=cronjob/todo-backup "$job"
kubectl -n project wait --for=condition=complete "job/$job" --timeout=10m
kubectl -n project logs "job/$job" -c upload
gcloud storage ls -l "gs://$BUCKET/"
```

Set `OBJECT` to the full `gs://` URL of the new dump. Restore it to a fresh database and check the saved todo before removing the test database.

```sh
archive=$(mktemp)
gcloud storage cp "$OBJECT" "$archive"
kubectl -n project exec postgres-0 -- createdb -U postgres restore_check
kubectl -n project exec -i postgres-0 -- pg_restore -U postgres --exit-on-error -d restore_check < "$archive"
kubectl -n project exec postgres-0 -- psql -U postgres -d restore_check -c 'SELECT id, text FROM todos ORDER BY id'
kubectl -n project exec postgres-0 -- dropdb -U postgres restore_check
rm "$archive"
```

Keep downloaded dumps outside Git. When retiring the lab, delete the CronJob and ServiceAccount with `kubectl delete -f todo_app/gke/backup.yaml` and the ConfigMap with `kubectl -n project delete configmap todo-backup`. The bucket survives cluster deletion. Set a retention policy for real backups or remove disposable lab objects and the bucket after testing.

## 3.11 Resource requests and limits

The scheduler uses requests to place Pods. CPU limits throttle bursts, while exceeding the memory limit can cause a container to be killed. The Todo [Kustomization](../kustomization.yaml) sizes PostgreSQL separately so the Ping-pong database keeps its existing settings.

| Container | CPU request / limit | Memory request / limit |
| --- | --- | --- |
| Frontend, backend and Wikipedia job, each | 50m / 300m | 96Mi / 192Mi |
| PostgreSQL | 100m / 500m | 256Mi / 512Mi |
| PostgreSQL startup check | 10m / 100m | 16Mi / 64Mi |
| Backup dump | 50m / 250m | 32Mi / 128Mi |
| Backup upload | 100m / 500m | 192Mi / 384Mi |

Create a todo, reload the page and check the running containers. Short jobs may finish between metrics samples, so check their completion and restart counts as well.

```sh
kubectl -n project top pods --containers
kubectl -n project get pods,jobs
```

During a GKE test I added a todo, reloaded the page and sent 80 GET requests across the frontend and backend. One sample showed 10m CPU and 16Mi memory for each Node.js service and 40m CPU and 36Mi for PostgreSQL. These are spot measurements. The limits leave room for startup, photo downloads and database activity. Both jobs completed and all seven containers had zero restarts.

## 3.12 GKE logs

Enable [workload logging on GKE](https://cloud.google.com/kubernetes-engine/docs/how-to/view-logs). Create a todo in the browser, then open **Logging → Logs Explorer** in the cluster's Google Cloud project. Set the time range to include the request and run this query.

```text
resource.type="k8s_container"
resource.labels.namespace_name="project"
resource.labels.container_name="todo-backend"
jsonPayload.method="POST"
jsonPayload.path="/todos"
jsonPayload.status=201
```

The backend writes a JSON line to standard output after inserting the row. The [Cloud Logging](https://cloud.google.com/monitoring/kubernetes-engine) entry below shows the successful POST and the Pod that served it. I used `gcloud logging read` with an extra filter for the test todo to isolate that request.

![Cloud Logging shows POST /todos returning 201 for Check the GKE logs in the todo-backend container](gke/todo-created.png)

## Local cluster

Start the [local cluster](../README.md#local-cluster) and deploy the [Todo backend](../todo_backend/) first. Run these commands from `todo_app/`.

```sh
docker build -t dwk-todo-app:4.5 .
k3d image import dwk-todo-app:4.5 -c dwk-helsinki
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

## 4.2 Readiness and liveness

The [frontend probes](manifests/deployment.yaml) request the page at `/`. The [backend probes](../todo_backend/manifests/deployment.yaml) check two endpoints. Readiness (`/readyz`) runs `SELECT 1` against PostgreSQL. Liveness (`/healthz`) checks the backend itself. If PostgreSQL goes offline, Kubernetes stops routing traffic to the backend and leaves its container running.

1. Follow the [local setup](#local-cluster) and run `kubectl -n project get pods -w`.
2. Save a todo at [My todos](http://127.0.0.1:8081/), then click **Break app**.
3. The backend returns HTTP 503 for requests, including both probes. Watch `todo-backend` go from `1/1` to `0/1`. After two failed liveness checks, Kubernetes restarts the container in the same Pod.
4. When the Pod returns to `1/1`, the restart count should increase by one. The form reopens automatically. Reload to verify the saved todo, then add another.

The [local Ingress](manifests/ingress.yaml) routes `POST /break` to the backend. The public GKE Gateway has no route for this test.
