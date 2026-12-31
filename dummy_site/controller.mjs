import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { setTimeout as sleep } from 'node:timers/promises';

const account = '/var/run/secrets/kubernetes.io/serviceaccount';
const namespace = readFileSync(`${account}/namespace`, 'utf8').trim();
const sites = `/apis/stable.dwk/v1/namespaces/${namespace}/dummysites`;

async function request(path, resource) {
  const token = readFileSync(`${account}/token`, 'utf8').trim();
  const response = await fetch(`https://kubernetes.default.svc${path}`, {
    method: resource ? 'PATCH' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(resource && { 'Content-Type': 'application/apply-patch+yaml' }),
    },
    body: JSON.stringify(resource),
    signal: AbortSignal.timeout(resource ? 15000 : 75000),
  });
  if (!response.ok) {
    throw new Error(`${path}: ${response.status} ${(await response.json()).reason}`);
  }
  return response;
}

async function apply(collection, resource) {
  const path = `${collection}/${resource.metadata.name}?fieldManager=dummysite-controller`;
  const response = await request(path, resource);
  await response.body.cancel();
}

async function reconcile({ apiVersion, kind, metadata, spec }) {
  if (metadata.deletionTimestamp) return;
  const { name, uid } = metadata;
  const ownerReferences = [{ apiVersion, kind, name, uid, controller: true }];
  const child = { name: `site-${name}`, namespace, ownerReferences };
  const labels = { app: 'dummysite', site: name };
  const volume = { name: 'html', mountPath: '/html' };

  await apply(`/apis/apps/v1/namespaces/${namespace}/deployments`, {
    apiVersion: 'apps/v1', kind: 'Deployment', metadata: child,
    spec: {
      selector: { matchLabels: labels },
      template: {
        metadata: { labels },
        spec: {
          automountServiceAccountToken: false,
          volumes: [{ name: 'html', emptyDir: {} }],
          initContainers: [{
            name: 'download',
            image: 'curlimages/curl:8.17.0',
            args: ['--fail', '--show-error', '--silent', '--location', '--globoff',
              '--proto', '=http,https', '--max-time', '30', '--max-filesize', '10485760',
              '--output', '/html/index.html', '--url', spec.website_url],
            volumeMounts: [volume],
          }],
          containers: [{
            name: 'nginx',
            image: 'nginxinc/nginx-unprivileged:1.30-alpine',
            volumeMounts: [{ name: 'html', mountPath: '/usr/share/nginx/html', readOnly: true }],
            readinessProbe: { httpGet: { path: '/', port: 8080 } },
          }],
        },
      },
    },
  });
  await apply(`/api/v1/namespaces/${namespace}/services`, {
    apiVersion: 'v1', kind: 'Service', metadata: child,
    spec: { selector: labels, ports: [{ port: 80, targetPort: 8080 }] },
  });
  console.log(`Applied ${child.name}`);
}

async function sync() {
  const { items, metadata } = await (await request(sites)).json();
  for (const site of items) await reconcile(site);

  const response = await request(`${sites}?watch=true&resourceVersion=${metadata.resourceVersion}&timeoutSeconds=60`);
  for await (const line of createInterface({ input: Readable.fromWeb(response.body) })) {
    const { type, object } = JSON.parse(line);
    if (type === 'ERROR') throw new Error(object.reason);
    if (type === 'ADDED' || type === 'MODIFIED') await reconcile(object);
  }
}

while (true) {
  try {
    await sync();
  } catch (error) {
    console.error(error.message);
    await sleep(5000);
  }
}
