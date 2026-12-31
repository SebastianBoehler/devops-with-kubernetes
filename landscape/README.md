# CNCF Landscape

I circled the 16 projects I used directly in pink and eight dependencies in green. The [full image](landscape.png) combines the Projects and products grid with the Platform section of the [CNCF Landscape](https://landscape.cncf.io/). GKE appears under Hosted.

## Used directly

| Projects | Where I used them |
| --- | --- |
| Kubernetes, K3s, Google Kubernetes Engine | I ran the exercises locally with k3d and K3s, then deployed the [Todo project](../todo_app/#gke) on GKE. |
| Traefik | I routed traffic into the local cluster with [Ingress](https://github.com/SebastianBoehler/devops-with-kubernetes/blob/1.9/log_output/manifests/ingress.yaml). |
| PostgreSQL | I stored the [Ping-pong counter](../ping_pong/index.mjs) and [todos](../todo_backend/) in separate databases. |
| Grafana, Grafana Loki | I used [Grafana Explore](../todo_backend/#check-rejected-todos-in-grafana) to find rejected todo requests in Loki. |
| GitHub Actions, Argo | [GitHub Actions](../.github/workflows/gitops.yaml) built the images. Argo CD deployed the manifests. I used Argo Rollouts for the [Ping-pong canary](../ping_pong/canary/). |
| Helm, Prometheus | I installed [Prometheus](../prometheus/) with Helm and counted pods owned by StatefulSets. |
| NATS | I sent todo events from the backend to the [broadcaster](../broadcaster/). |
| NGINX | I served the HTML for [DummySite](../dummy_site/) and [Wikipedia](../wikipedia/). |
| Istio, Kiali | I split [greeter traffic](../log_output/mesh/split.yaml) with Istio and checked the [distribution in Kiali](../log_output/mesh/kiali.png). |
| Knative | I deployed [Ping-pong](../ping_pong/knative/) as a Knative Service and tested scale to zero. |

## Used indirectly

| Projects | What depended on them |
| --- | --- |
| CoreDNS | Log output resolved the Ping-pong service name through the cluster DNS server. |
| Container Network Interface (CNI), Flannel | K3s used the Flannel CNI plugin to network the pods. |
| containerd, runc | The K3s nodes used containerd with the runc runtime to start the containers. |
| Envoy | Kourier used Envoy to route requests to Ping-pong. |
| Redis | The [Argo CD installation](https://github.com/argoproj/argo-cd/blob/v3.6.7/manifests/core-install.yaml) used Redis as a cache. |
| Google Persistent Disk | GKE provisioned [persistent disks](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/persistent-volumes) for the Todo project's volume claims. |

![CNCF Landscape with pink circles for direct use and green circles for dependencies](landscape.png)
