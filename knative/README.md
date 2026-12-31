# Knative Serving

Use a fresh k3d cluster without Traefik. These commands follow the [YAML installation guide](https://knative.dev/docs/install/yaml-install/serving/install-serving-with-yaml/) with Serving and Kourier 1.23.2 for Kubernetes 1.34. Run from this directory.

```sh
k3d cluster create dwk-knative --agents 2 \
  -p '127.0.0.1:8082:30080@agent:0' -p '127.0.0.1:8081:80@loadbalancer' \
  --k3s-arg '--disable=traefik@server:0' --image rancher/k3s:v1.34.1-k3s1
test "$(kubectl config current-context)" = k3d-dwk-knative
version=knative-v1.23.2
serving="https://github.com/knative/serving/releases/download/$version"
kubectl apply -f "$serving/serving-crds.yaml"
kubectl apply -f "$serving/serving-core.yaml"
kubectl apply -f "https://github.com/knative-extensions/net-kourier/releases/download/$version/kourier.yaml"
kubectl -n knative-serving patch configmap config-network --type merge \
  -p '{"data":{"ingress-class":"kourier.ingress.networking.knative.dev"}}'
kubectl -n knative-serving wait --for=condition=Available deploy --all --timeout=7m
kubectl -n kourier-system wait --for=condition=Available deploy --all --timeout=4m
kubectl -n kourier-system get svc kourier
```

Once Kourier has an external IP, configure Magic DNS and deploy the [hello service](hello.yaml).

```sh
kubectl apply -f "$serving/serving-default-domain.yaml"
kubectl -n knative-serving wait --for=condition=complete job/default-domain --timeout=3m
kubectl apply -f hello.yaml
kubectl wait --for=condition=Ready ksvc/hello --timeout=4m
kubectl get ksvc
host=$(kubectl get ksvc hello -o jsonpath='{.status.url}' | cut -d/ -f3)
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
```

## Scale to zero

Leave the service idle until its pod disappears. The next request should start a new pod and return `Hello World!` again.

```sh
kubectl wait --for=delete pod -l serving.knative.dev/revision=hello-world --timeout=3m
kubectl get deployments,pods
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
kubectl get pods
```

## Split traffic

The [update](update.yaml) changes the revision name and `TARGET`. Check that the new revision serves `Hello Knative!` before applying the [50/50 split](split.yaml).

```sh
kubectl patch ksvc hello --type=json --patch-file update.yaml
kubectl wait --for=jsonpath='{.status.latestReadyRevisionName}'=hello-knative ksvc/hello --timeout=3m
kubectl wait --for=condition=Ready ksvc/hello --timeout=1m
curl -fsS -H "Host: $host" http://127.0.0.1:8081/
kubectl patch ksvc hello --type=merge --patch-file split.yaml
kubectl get ksvc hello -o jsonpath='{range .status.traffic[*]}{.revisionName}{" "}{.percent}{"%\n"}{end}'
```

Once both revisions show 50% traffic, count the responses.

```sh
for i in $(seq 1 500); do
  curl -fsS -H "Host: $host" http://127.0.0.1:8081/
done | sort | uniq -c
```

On k3d, the deployment reached zero replicas after the service went idle. The next request created a new pod and returned `Hello World!`. Both revisions then reported 50% traffic. Out of 500 requests, 265 returned `Hello World!` and 235 returned `Hello Knative!`.

Remove the test cluster with `k3d cluster delete dwk-knative`.
