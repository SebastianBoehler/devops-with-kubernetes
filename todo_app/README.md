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
export BRANCH=main
export TAG=$(git rev-parse HEAD)
bash todo_app/gke/build.sh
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

## Automatic deployment

The [workflow](../.github/workflows/deploy.yaml) builds and deploys all three images on branch pushes when `GKE_DEPLOY_ENABLED` is `true`. Each image uses the commit SHA as its tag. Tags and branch deletions skip deployment.

`main` uses `project`. A branch such as `demo` gets `todo-demo` with its own Gateway, database password and disks. Use valid Kubernetes namespace names for branches. [Long names](gke/branch.sh) over 58 characters use a hash to fit the namespace limit. Repeated pushes reuse the branch's password and storage.

1. Complete the GKE setup above through creation of the database Secret. Use a dedicated lab cluster because the deployer can create namespaces and manage workloads across the cluster. Keep the `dwk` repository in the cluster's region.
2. Configure [Workload Identity Federation](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account) for this repository, the `gke` environment and the deployment workflow on trusted branch pushes. Also allow the deletion workflow on the default branch for `delete` events. Give the service account Cluster Viewer on the project and Artifact Registry Writer on the repository.
3. Set `SERVICE_ACCOUNT` to the deployer's email. As the cluster administrator, grant the [cluster role](gke/deployer.yaml) once.

```sh
kubectl apply -f todo_app/gke/deployer.yaml
kubectl create clusterrolebinding todo-deployer --clusterrole=todo-deployer --user="$SERVICE_ACCOUNT"
```

4. Allow `main` and trusted preview branches in the GitHub environment `gke`. Set its secrets `GKE_PROJECT`, `GKE_ZONE`, `GKE_CLUSTER`, `SERVICE_ACCOUNT` and `WORKLOAD_IDENTITY_PROVIDER`. The provider value is its full resource name.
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
