# DevOps with Kubernetes

University of Helsinki · [2026 course](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026) · TKT21027

## First deploy

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-2/first-deploy)

Each exercise links to the application at its numbered Git tag. The application README explains how to build and run that version.

| Exercise | Application | What to check |
| --- | --- | --- |
| [1.1](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.1/log_output) | [Log output](log_output/) | One random ID per process, with a new timestamp every five seconds. |
| [1.2](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.2/todo_app) | [Todo app](todo_app/) | The server listens on `PORT` and logs the selected port at startup. |
| [1.3](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.3/log_output) | [Log output](log_output/) | Apply the Deployment manifest, restart it and compare the UUIDs. |
| [1.4](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.4/todo_app) | [Todo app](todo_app/) | Deploy from YAML and verify the HTTP response inside the Pod. |

## Introduction to networking

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-2/introduction-to-networking)

| Exercise | Application | What to check |
| --- | --- | --- |
| [1.5](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.5/todo_app) | [Todo app](todo_app/) | Forward port 8080 to the Pod and open `/` in a browser. |
| [1.6](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.6/todo_app) | [Todo app](todo_app/) | Open the NodePort Service on local port 8082. |
| [1.7](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.7/log_output) | [Log output](log_output/) | Compare the UUID at `/status` with the Pod logs. |
| [1.8](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.8/todo_app) | [Todo app](todo_app/) | Reach `/` through Ingress after switching the Service to ClusterIP. |
| [1.9](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.9/ping_pong) | [Ping-pong](ping_pong/) | Refresh `/pingpong` and check that `/status` still reaches Log output. |

## Introduction to storage

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-2/introduction-to-storage)

| Exercise | Application | What to check |
| --- | --- | --- |
| [1.10](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.10/log_output) | [Log output](log_output/) | One container writes a line every five seconds. The other serves it at `/status`. |
| [1.11](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.11/log_output) | [Log output](log_output/) | Compare the shared request count with [Ping-pong](ping_pong/) before and after replacing both Pods. |
| [1.12](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.12/todo_app) | [Todo app](todo_app/) | Reload the page and replace the Pod to check the ten-minute photo cache. |
| [1.13](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/1.13/todo_app) | [Todo app](todo_app/) | Enter a todo of up to 140 characters and add it to the list. |

## Networking between pods

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/networking-between-pods)

| Exercise | Application | What to check |
| --- | --- | --- |
| [2.1](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.1/log_output) | [Log output](log_output/) | Read the [Ping-pong](ping_pong/) count over HTTP without incrementing it. |
| [2.2](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.2/todo_app) | [Todo app](todo_app/) | Create a todo and reload to fetch it from the [Todo backend](todo_backend/). |

## Organizing a cluster

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/organizing-a-cluster)

| Exercise | Application | What to check |
| --- | --- | --- |
| [2.3](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.3/log_output) | [Log output](log_output/) and [Ping-pong](ping_pong/) | Run `kubectl -n exercises get deploy,svc,ingress` to see both apps and their shared Ingress. |
| [2.4](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.4/todo_app) | [Todo app](todo_app/) and [Todo backend](todo_backend/) | Run `kubectl -n project get deploy,svc,ingress,pvc` to see the project and its photo storage claim. |

## Configuring applications

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/configuring-applications)

| Exercise | Application | What to check |
| --- | --- | --- |
| [2.5](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.5/log_output) | [Log output](log_output/) | Open `/status` to see the mounted file and `MESSAGE` above the timestamp and count. |
| [2.6](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.6/todo_app) | [Todo app](todo_app/) and [Todo backend](todo_backend/) | Change `TODO_MAX_LENGTH` in the [ConfigMap](config/project.yaml), reapply it and restart both apps to test the new limit. |

## StatefulSets and Jobs

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/statefulsets-and-jobs)

| Exercise | Application | What to check |
| --- | --- | --- |
| [2.7](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.7/ping_pong) | [Ping-pong](ping_pong/) | Visit `/pingpong` and check that `/status` retains the count after replacing both the application and PostgreSQL Pods. |
| [2.8](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.8/todo_backend) | [Todo backend](todo_backend/) and [Todo app](todo_app/) | Add a todo, replace the backend and database Pods, then reload the page to see the saved item. |
| [2.9](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.9/todo_job) | [Wikipedia todo](todo_job/) | Run the hourly CronJob manually and compare its log with the new todo. |

## Monitoring

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-3/monitoring)

| Exercise | Application | What to check |
| --- | --- | --- |
| [2.10](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/2.10/todo_backend) | [Todo backend](todo_backend/) | Submit a 141-character todo with curl and find the rejected request in Grafana. |

## Google Kubernetes Engine

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-4/introduction-to-google-kubernetes-engine)

| Exercise | Application | What to check |
| --- | --- | --- |
| [3.1](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.1/ping_pong) | [Ping-pong](ping_pong/) | Send two requests to `/pingpong` through the external LoadBalancer IP. |
| [3.2](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.2/log_output) | [Log output](log_output/) and [Ping-pong](ping_pong/) | Compare `/status` before and after a request to `/pingpong` on the same Ingress IP. |
| [3.3](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.3/log_output) | [Log output](log_output/) and [Ping-pong](ping_pong/) | Check both paths through one Gateway and two ClusterIP Services. |
| [3.4](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.4/ping_pong) | [Ping-pong](ping_pong/) | Verify that the Gateway rewrites `/pingpong` to `/` and only one ping is counted. |

### Deployment pipeline

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-4/deployment-pipeline)

| Exercise | Application | What to check |
| --- | --- | --- |
| [3.5](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.5/todo_app) | [Todo app](todo_app/) | Build the project with [Kustomize](kustomization.yaml) and check the photo and todos on GKE. |
| [3.6](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.6/todo_app) | [Todo app](todo_app/) | A [GitHub Actions workflow](.github/workflows/deploy.yaml) builds and deploys all three images on pushes to `main`. |
| [3.7](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.7/todo_app) | [Todo app](todo_app/) | Push to a branch and check its separate [environment](todo_app/#automatic-deployment). |
| [3.8](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.8/todo_app) | [Todo app](todo_app/) | Delete the test branch and verify the [cleanup workflow](.github/workflows/delete.yaml) removes only its environment. |

### GKE features

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-4/gke-features)

| Exercise | Application | What to check |
| --- | --- | --- |
| [3.9](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.9/todo_app) | [Todo app](todo_app/) | Compare [Cloud SQL and self-managed PostgreSQL](todo_app/#39-dbaas-vs-diy) for the Todo database. |
| [3.10](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.10/todo_app) | [Todo app](todo_app/) | Run the [daily backup](todo_app/#310-daily-postgresql-backup) and restore the archive into a separate database. |
| [3.11](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.11/todo_app) | [Todo app](todo_app/) | Check [CPU and memory requests and limits](todo_app/#311-resource-requests-and-limits) against live usage. |
| [3.12](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/3.12/todo_app) | [Todo app](todo_app/) | Find the [Cloud Logging entry](todo_app/#312-gke-logs) for a new todo. |

### GKE setup

Use a zonal GKE Standard cluster with IP aliasing, HTTP load balancing, Gateway API (`--gateway-api=standard`) and a default StorageClass. Set `PROJECT_ID`, `ZONE`, `CLUSTER` and `REGION` in your shell. The commands assume a Docker repository named `dwk` in Artifact Registry. The node service account needs read access to that repository.

```sh
export KUBECONFIG="$(mktemp -d)/config"
gcloud container clusters get-credentials "$CLUSTER" --zone="$ZONE" --project="$PROJECT_ID"
export REGISTRY="$REGION-docker.pkg.dev/$PROJECT_ID/dwk"
gcloud auth configure-docker "$REGION-docker.pkg.dev"
kubectl config current-context
kubectl get gatewayclass gke-l7-global-external-managed
```

Check the context before applying any manifests. Run the application instructions from the repository root in this shell. GKE nodes, disks and load balancers can incur charges. Delete the exposed resources before deleting the cluster and check for leftover disks, addresses and images.

## Update strategies and Prometheus

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-5/update-strategies-and-prometheus)

| Exercise | Application | What to check |
| --- | --- | --- |
| [4.1](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.1/log_output) | [Log output](log_output/) and [Ping-pong](ping_pong/) | Check [readiness](log_output/#41-readiness) before and after starting PostgreSQL. |
| [4.2](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.2/todo_app) | [Todo app](todo_app/) and [Todo backend](todo_backend/) | Use [Break app](todo_app/#42-readiness-and-liveness) to trigger a restart and check that saved todos survive. |
| [4.3](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.3/prometheus) | [Prometheus](prometheus/) | Compare the PromQL count of Pods owned by StatefulSets with the owners reported by Kubernetes. |
| [4.4](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.4/ping_pong) | [Ping-pong](ping_pong/) | Test the [canary](ping_pong/#44-canary-rollout) with a CPU threshold that rejects the update, then allow it to pass. |
| [4.5](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.5/todo_app) | [Todo app](todo_app/) and [Todo backend](todo_backend/) | Check a todo, reload, then uncheck it and verify that both changes persist. |

## Messaging systems

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-5/messaging-systems)

| Exercise | Application | What to check |
| --- | --- | --- |
| [4.6](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.6/broadcaster) | [Broadcaster](broadcaster/) and [Todo backend](todo_backend/) | Create, complete and reopen a todo. Verify one webhook delivery per change with six replicas. |

## GitOps

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-5/gitops)

| Exercise | Application | What to check |
| --- | --- | --- |
| [4.7](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.7/log_output) | [Log output](log_output/) | Push to `main` and verify that Argo CD updates both Log output containers and Ping-pong. |
| [4.8](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.8/todo_app) | [Todo app](todo_app/) | Check that Argo CD rolls out the Todo project after a push to `main` and saved todos survive. |
| [4.9](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.9/todo_app) | [Todo app](todo_app/) | Deploy main to staging and tags to production. Check webhook delivery and backups in production only. |
| [4.10](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/4.10/todo_app) | [Todo app](todo_app/) | Follow the image tags from this repository to the [deployment configuration](https://github.com/SebastianBoehler/devops-with-kubernetes-config/tree/4.10). |

## Custom resource definitions

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-6/custom-resource-definitions)

| Exercise | Application | What to check |
| --- | --- | --- |
| [5.1](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.1/dummy_site) | [DummySite](dummy_site/) | Create a site, open the HTML copy and delete the site to remove its Deployment and Service. |

## Service mesh

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-6/service-mesh)

| Exercise | Application | What to check |
| --- | --- | --- |
| [5.2](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.2/istio) | [Bookinfo](istio/) | Inspect the Kiali graph, test access through the waypoint and count requests to each Reviews version. |
| [5.3](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.3/log_output) | [Log output](log_output/) | Check the greeting in each status response and the 75/25 HTTPRoute in Kiali. |
| [5.4](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.4/wikipedia) | [Wikipedia](wikipedia/) | Start with the Kubernetes article, then check that the sidecar replaces it without restarting NGINX. |

## Beyond Kubernetes

[Course instructions](https://courses.mooc.fi/org/uh-cs/courses/devops-with-kubernetes-2026/chapter-6/beyond-kubernetes)

Exercise 5.5 is a written comparison submitted directly on the course page.

| Exercise | Application | What to check |
| --- | --- | --- |
| [5.6](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.6/knative) | [Knative](knative/) | Call the service, watch it scale to zero and split requests between two revisions. |
| [5.7](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.7/ping_pong) | [Ping-pong](ping_pong/) | Let the Knative Service scale to zero, then fetch the persisted count through Log output. |
| [5.8](https://github.com/SebastianBoehler/devops-with-kubernetes/tree/5.8/landscape) | [CNCF Landscape](landscape/) | Match the circled projects to their use in the exercises and their dependencies. |

## Local cluster

Run these commands in one shell with Docker running, k3d 5.8.3 and kubectl 1.36 installed. Use a separate kubeconfig so the lab only targets this cluster.

```sh
export KUBECONFIG="$(mktemp -d)/config"
k3d cluster create dwk-helsinki --agents 2 --image rancher/k3s:v1.36.8-k3s1 --api-port 127.0.0.1:16443 \
  --port 127.0.0.1:8081:80@loadbalancer --wait
kubectl wait --for=condition=Ready nodes --all --timeout=90s
kubectl get nodes
```

Check for one server and two agents marked `Ready`. Follow the app instructions in the same shell. The image import copies each local build to the cluster nodes.

For Ingress exercises, wait for the Traefik controller before opening port 8081. On a new cluster, k3s installs it after the nodes become ready.

```sh
kubectl wait -n kube-system --for=create deployment/traefik --timeout=180s
kubectl rollout status -n kube-system deployment/traefik --timeout=180s
```

When finished, remove the lab with `k3d cluster delete dwk-helsinki` and close the shell.

## AI use

I used Codex to read the course instructions, set up the local cluster, implement the applications and manifests, and test them locally and on GKE.
