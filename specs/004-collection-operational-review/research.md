# Design Decisions

## Approval and discovery

Use the independent Admin record and the coordination policy command. Extend that command with an approved discovery mode and entry URLs. Keep the environment scope `live` or `test` separate from the discovery mode. The runtime account keeps read access to policy. The API shows the selected mode to operators.

Use category listings under the recorded approval. Use an approved sitemap or listing entries for store-wide discovery. A live policy must match the independent record before activation. Reuse the Sprint 4 RoboCore adapter for product retrieval. Add discovery parsing for the approved category. The controlled store supplies both approved paths in its fixture.

A policy change through the runtime API requires broader database privileges. The existing local Admin workflow uses a separate approval record and preserves the current access boundary. A site map alone supplies no approval.

## Durable collection

Use MongoDB as the source of job state. Save intent before publication to RabbitMQ. Use broker publication confirmation and recover pending sends from MongoDB. Accept repeated messages. Claim jobs with a durable lease. A lease gives one worker a time limit for a claim. Use a claim token to prevent stale workers from writing results.

A broker-only schedule loses the durable link between an offer and its collection intent. A write to each service can fail independently. Use idempotent writes with stable IDs and recovery scans for each interruption point.

## Cron and queue decisions

Use cron in Compose with two one-shot commands. Both commands start every five minutes in UTC. The first automatic scan starts at the next boundary. An operator can start either command immediately for a demo. Native Kubernetes CronJobs can call the same commands. [Kubernetes CronJobs](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/).

Use one offer scan for first retrieval and later refresh. The prior Go timer design tied the scan schedule to a persistent process. The one-shot commands let both environments use the same scan logic. Keep daily discovery and six-hour collection.

Use one durable queue with two routing keys. This lets both kinds of work use the same worker pool. Two queues permit separate worker pools but add deployment choices. Require publisher confirmation and mandatory routing. Treat a returned message as unsent. The worker recovers unsent jobs and due retries every ten seconds. This keeps retry delays independent of cron. [RabbitMQ confirmations](https://www.rabbitmq.com/docs/confirms).

## Backend baseline

Use the agreed Sprint 4 backend revision for contract regression tests. The current local revision is `5776d65`. Record the agreed revision before refactoring and include pending catalog changes that enter that baseline.

Use monitoring for the local package pattern and Goduit for the reference layout and interfaces. Keep the refactor separate from the additive storage upgrade. Keep existing role order and response behavior. The standards give the required common error shape. [Backend standards](../../docs/refactor-backend-standards.md).

## Identity and publication

Reuse the Sprint 4 identifiers, observation records, publication filter, and time-based ordering. Add variant and package evidence for new or reapproved links. If a Sprint 4 link lacks this evidence, require review before a new Sprint 5 result can publish. Existing history keeps its Sprint 4 decisions and expiry. This preserves existing history and prevents new publication with insufficient evidence.

Record review decisions with actor, reason, and time. Give an observation at most one final review. Use the original collection time for comparison order. An approved older observation that is still current can enter history. A newer publication stays first. Record approval of expired data without publishing the result. The operator requests a new collection.

The existing public query can read those records. A separate read model adds storage and recovery duties. The project documents place that design in future work. [Sprint 4 proposal](../003-catalog-comparison/research.md#query-analysis-and-future-read-model).

## Operations and verification

Reuse the local test stack and retained-storage tests. Extend the controlled store for discovery, timing, and faults. Use a separate controlled domain for tests of independence. Use the same request admission code for live and controlled requests. Use distinct policy records and schedules.

The later experiment uses 100 offers across four controlled domains, one and four workers, and three repetitions. Keep timing and request counts available for that experiment. Sprint 5 establishes the collection path. The later sprint owns the experiment results. [Project rules](../../price-crawler.md#112-experimento-serial-versus-paralelo).
