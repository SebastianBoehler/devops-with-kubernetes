# GitOps

The [workflow](../.github/workflows/gitops.yaml) publishes images to GitHub Container Registry. It checks out the [configuration repository](https://github.com/SebastianBoehler/devops-with-kubernetes-config) and runs [promote.sh](promote.sh) there. The image tag is the full source commit SHA.

A push to `main` updates Log output, Ping-pong and Todo staging. A Git tag updates Todo production. Argo CD watches the configuration repository's `main` branch. The manifests here for earlier exercises remain available for manual deployment.

To configure GitHub Actions, add a writable deploy key to the configuration repository and save the private key as the Actions secret `CONFIG_DEPLOY_KEY` in the source repository. Keep database passwords and the production webhook in Kubernetes Secrets.

See the [4.10 configuration and cluster setup](https://github.com/SebastianBoehler/devops-with-kubernetes-config/tree/4.10).
