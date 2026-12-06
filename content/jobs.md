# Queue background jobs

Generate a job and apply the queue migration:

```sh
luxid gen job refresh_report
luxid migrate
```

The first job generator creates the queue migration in the app's migrations directory. Later jobs reuse it. If your app uses an explicit migration list, include the migration that creates the jobs table in that list. Put the job logic in `src/jobs/refresh_report.lua` and return a function that accepts the JSON-compatible payload. For example, an app with a reports service could use:

```lua
local Reports = require("src.services.reports")

return function(payload)
    Reports.refresh(payload.report_id)
end
```

Push work from a controller or another part of the app. `delay` is measured in seconds, and failed jobs retry with exponential backoff up to `attempts` times:

```lua
local Jobs = require("luxid.queue.jobs")

Jobs.push("refresh_report", { report_id = 42 }, {
    queue = "reports",
    delay = 10,
    attempts = 5,
})
```

Start a worker for the matching queue:

```sh
luxid jobs work --queue reports
```

Run one available job and exit with `--once`. Run multiple worker processes to process jobs concurrently. Workers claim jobs with database locks and a five-minute lease; if a worker stops before finishing, another worker can reclaim the job after the lease expires. Handlers should be safe to run more than once, since a worker can stop after performing an action but before recording completion. For long work, call `Jobs.heartbeat()` from the handler periodically to renew its lease.

The worker loads a job file the first time it claims a job with that name and keeps the handler until the worker restarts. Existing handlers registered with `Jobs.register` still take precedence.

Inspect permanently failed jobs with `luxid jobs failed`, and put one back on the queue with `luxid jobs retry <id>`. Job records, including the last error, remain available until manually retried or removed from the database.

## Schedule recurring jobs

```sh
luxid gen schedule
luxid migrate
```

Declare recurring jobs in `src/schedule.lua`. Each task has a unique name and a job name that matches its worker handler.

```lua
return {
    { name = "refresh_reports", job = "refresh_report", every = 3600,
        queue = "reports", payload = { report_id = 42 } },
    { name = "daily_digest", job = "send_digest", daily_at = "02:30", queue = "mail" },
}
```

Run `luxid schedule run` for one scheduling pass. For recurring operation, have cron call it from the app root, and run `luxid jobs work --queue reports` for the reports queue or `luxid jobs work --queue mail` for mail. `every` takes seconds. `daily_at` uses UTC. A pass considers the current time slot and does not replay earlier slots. The database lets concurrent scheduler processes queue each named task once per slot. Use a scheduler interval short enough for the timing you need.
