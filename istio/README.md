# Bookinfo on Istio ambient

I used the [Istio ambient walkthrough](https://istio.io/latest/docs/ambient/getting-started/) with Istio 1.32.2, k3d 5.8.3 and K3s v1.36.8. The six Bookinfo Pods each ran one application container. The node proxies (ztunnels) handled encrypted connections and workload identities. A waypoint enforced the HTTP method and routed requests between versions of Reviews.

## Observed results

| Test | Result |
| --- | --- |
| Gateway-only policy | The gateway served the page. A direct request from curl got a connection reset. |
| Waypoint, GET from curl | HTTP 200, Simple Bookstore App |
| Waypoint, DELETE from curl | HTTP 403 |
| Waypoint, GET from reviews-v1 | HTTP 403 |
| 100 requests through the weighted route | 92 to v1, 8 to v2, 0 to v3 |

Kiali shows the traffic over five minutes, including requests outside the 100-page sample. Only the v2 path called Ratings in this split.

![Kiali traffic graph showing Productpage calling Details and both Reviews versions](bookinfo.png)

## Install

Download the [Istio 1.32.2 distribution](https://github.com/istio/istio/releases/tag/1.32.2). From this directory, set `ISTIO` to the extracted directory. Use a fresh cluster. This K3s version looks for network plugins in `/var/lib/rancher/k3s/data/cni`, so set that path explicitly.

```sh
export PATH="${ISTIO:?Set ISTIO}/bin:$PATH"
SAMPLES="$ISTIO/samples"
export KUBECONFIG="$(mktemp)"
k3d cluster create bookinfo --image rancher/k3s:v1.36.8-k3s1 --agents 2 \
  --k3s-arg '--disable=traefik@server:*' \
  --kubeconfig-update-default=false --kubeconfig-switch-context=false
k3d kubeconfig get bookinfo > "$KUBECONFIG"
kubectl apply --server-side -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.7.0/experimental-install.yaml
istioctl install --set profile=ambient --set values.global.platform=k3d \
  --set values.cni.cniBinDir=/var/lib/rancher/k3s/data/cni -y
kubectl apply -f "$SAMPLES/bookinfo/platform/kube/bookinfo.yaml" \
  -f "$SAMPLES/bookinfo/platform/kube/bookinfo-versions.yaml"
kubectl apply -f "$SAMPLES/bookinfo/gateway-api/bookinfo-gateway.yaml"
kubectl annotate gateway bookinfo-gateway networking.istio.io/service-type=ClusterIP
kubectl wait --for=condition=Programmed gateway/bookinfo-gateway --timeout=5m
kubectl wait --for=condition=Available deployments --all --timeout=5m
kubectl port-forward service/bookinfo-gateway-istio 8080:80 &
gateway_pid=$!
```

Open [the product page](http://localhost:8080/productpage) before adding the namespace to the mesh.

## Observe traffic

The bundled Prometheus Service runs in `istio-system` on port 9090. Set the Kiali URL to match that Service.

```sh
kubectl label namespace default istio.io/dataplane-mode=ambient
kubectl apply -f "$SAMPLES/addons/prometheus.yaml"
kubectl -n istio-system rollout status deployment/prometheus
sed '/^      prometheus:$/a\
        url: http://prometheus.istio-system:9090
' "$SAMPLES/addons/kiali.yaml" | kubectl apply -f -
kubectl -n istio-system rollout status deployment/kiali
istioctl ztunnel-config workloads
for i in $(seq 1 100); do curl -fsS -o /dev/null http://localhost:8080/productpage; done
istioctl dashboard kiali
```

In **Traffic Graph**, select the `default` namespace and the versioned app graph. To reproduce the screenshot, select ambient and HTTP traffic after the routing test. Allow time for Prometheus to scrape the traffic. Press Ctrl-C to stop the dashboard.

## Check access

The [first policy](gateway-only.yaml) allows the gateway to reach Productpage. The same request from the curl Pod should succeed before the policy and fail after it propagates.

```sh
kubectl apply -f "$SAMPLES/curl/curl.yaml"
kubectl rollout status deployment/curl
url=http://productpage:9080/productpage
kubectl exec deploy/curl -- curl -fsS "$url" | grep '<title>'
kubectl apply -f gateway-only.yaml
curl -fsS http://localhost:8080/productpage | grep '<title>'
kubectl exec deploy/curl -- curl -sS "$url"
```

Enroll a waypoint and [allow it through the ztunnel](waypoint.yaml). At the waypoint only the curl identity can send a GET to Productpage. Wait for the policies to propagate before testing.

```sh
istioctl waypoint apply --enroll-namespace --wait
kubectl apply -f waypoint.yaml
kubectl exec deploy/curl -- curl -sS -X DELETE -w '%{http_code}\n' "$url"
kubectl exec deploy/reviews-v1 -- curl -sS -w '%{http_code}\n' "$url"
kubectl exec deploy/curl -- curl -fsS "$url" | grep '<title>'
```

## Split Reviews traffic

The [route](reviews.yaml) gives v1 a weight of 90 and v2 a weight of 10. Run the count after the waypoint accepts the route. Each page repeats the same Pod name for two reviews, so count each version once per page. The counts vary between runs.

```sh
kubectl apply -f reviews.yaml
kubectl describe httproute reviews
kubectl exec deploy/curl -- sh -ec '
  for i in $(seq 1 100); do
    curl -fsS http://productpage:9080/productpage | grep -o "reviews-v[123]-" | sort -u
  done' | sort | uniq -c
```

## Clean up

Stop the port forward and remove the dedicated cluster, including Istio, Bookinfo, Prometheus and Kiali.

```sh
kill "$gateway_pid"
k3d cluster delete bookinfo
unset KUBECONFIG
```
