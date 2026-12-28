# 4.3 Pods created by StatefulSets

```promql
count(count by (pod) (kube_pod_info{namespace="prometheus", created_by_kind="StatefulSet"}))
```

The inner count groups matching series by Pod name. The outer count returns the number of distinct Pods in the `prometheus` namespace. A Pod owned by a ReplicaSet does not match.

## Run locally

Start the [local cluster](../README.md#local-cluster). Install Prometheus with Helm. Three Alertmanager replicas give the StatefulSet three Pods to count.

```sh
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm upgrade --install prom prometheus-community/prometheus --version 31.3.4 \
  --namespace prometheus --create-namespace \
  --set alertmanager.replicaCount=3,server.global.scrape_interval=15s \
  --set prometheus-node-exporter.enabled=false,prometheus-pushgateway.enabled=false \
  --wait --timeout 6m
kubectl -n prometheus port-forward service/prom-prometheus-server 9090:80
```

Open [Prometheus](http://127.0.0.1:9090/query), enter the query and select **Execute**. After the first scrape, the table should show `3`. Compare it with the owner of each Pod in another terminal.

```sh
kubectl -n prometheus get pods -o custom-columns='POD:.metadata.name,OWNER:.metadata.ownerReferences[0].kind'
```
