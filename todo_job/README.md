# Hourly Wikipedia todo

Deploy the [Todo backend](../todo_backend/) first. The [CronJob](manifests/cronjob.yaml) runs at the start of every hour in the `project` namespace. It reads the redirect from Wikipedia's Special:Random page and posts `Read <article URL>` to the backend Service.

From `todo_job/`, build the image and apply the schedule.

```sh
docker build -t dwk-todo-job:2.9 .
k3d image import dwk-todo-job:2.9 -c dwk-helsinki
kubectl apply -f manifests/
kubectl -n project get cronjob wikipedia-todo
```

To test immediately, run a Job from the same template.

```sh
job=wiki-check-$(date +%s)
kubectl -n project create job "$job" --from=cronjob/wikipedia-todo
kubectl -n project wait --for=condition=complete "job/$job" --timeout=90s
kubectl -n project logs "job/$job"
```

With the [Todo app](../todo_app/) deployed, reload [My todos](http://127.0.0.1:8081/). Look for the entry printed by the Job. The Job uses the backend's [path and length limit](../config/project.yaml). It requests another article if the URL is too long and fails after three unsuccessful choices.
