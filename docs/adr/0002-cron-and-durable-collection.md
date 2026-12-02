# Start collection scans with cron

Docker Compose uses cron to start two Go commands. The Kubernetes demo can use the same commands. MongoDB keeps due times and job intent. RabbitMQ carries job IDs to a shared worker pool. A separate worker recovery scan keeps retries independent of the five-minute cron interval.
