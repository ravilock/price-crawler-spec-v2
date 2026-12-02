# Implementation Plan for Collection and Operational Review

Date 2026-12-01. The coordination checkout stays on `main`. [Feature specification](spec.md).

## Summary

Extend the current backend with discovery, scheduled collection, and operational review. Use MongoDB for collection intent and results. Use RabbitMQ to transport jobs. Reuse the Sprint 4 public routes and records.

## Technical Context

| Area | Design |
| --- | --- |
| Runtime | Go 1.26.11, Echo, Swaggo, and Keycloak |
| Storage | MongoDB 7.0.48 and the existing Go driver |
| Transport | RabbitMQ and a Go AMQP 0-9-1 client |
| Deployment | Docker Compose with API, worker, cron, broker, and persistent database |
| Tests | Go unit tests, HTTP contract tests, integration tests, and a controlled store |
| Capacity | Start with 100 active offers per source. Share one request slot per domain. |
| Timing | Start requests at least ten seconds apart for each domain. Use stricter limits from the approval. |
| Evidence | Use a separate controlled stack and a separate approved live walkthrough. |

## Constitution Check

| Article | Before design | After design |
| --- | --- | --- |
| I | Require the full flow. | The design connects approved discovery, collection, review, and public reads. |
| II | Require tests that cover risk. | The evidence guide covers persistence, permissions, rules, errors, and the approved live store. |
| III | Keep roles and ownership. | Keycloak protects operations. The independent approval limits live access. |
| IV | Require local operation. | Compose adds the dependencies. The guide gives commands and expected results. |
| V | Keep sprint boundaries. | The partner owns browser work. Later modules stay in the roadmap. |
| VI | Require direct control flow and repository checks. | Tasks cover formatting, lint, contract checks, code review, and the handoff. |
| VII | Apply strict ASD-STE100. | The author uses the required linter on each artifact and the analysis report. |

Implementation evidence for all articles remains pending.

## Project Structure

| Repository | Paths and ownership |
| --- | --- |
| Backend | `services/backend/cmd`, `services/backend/internal/catalog`, `services/backend/internal/httpapi`, `services/backend/docs/swagger.json`, and `services/backend/tests/integration` |
| Coordination | `docker-compose.yaml`, `infra/mongodb`, `tests/integration`, `Makefile`, and this feature directory |
| Frontend partner | The partner implements the browser flow in the frontend repository. This plan contains the API and evidence handoff. |

## Scheduling design

A scan looks for sources or offers with work due. Use a Docker Compose cron service to start two one-shot Go commands. Copy the same worker binary into a separate image with a cron daemon. Use `*/5 * * * *` in UTC for both commands. The first automatic scan starts at the next five-minute boundary. The commands do not contact stores. If a scan cannot read or save its work, exit with an error. Recover a saved intent after a broker outage.

| Command | Select | Save and send |
| --- | --- | --- |
| `scan-discovery` | Select sources with an active approval and discovery due. Use the current approved mode. | Save one discovery intent with the source ID. Send its job ID. |
| `scan-offers` | Select active offers due for first retrieval or refresh. | Save one retrieval intent with the offer ID. Send its job ID. |

A discovery worker saves each accepted URL as a private offer due immediately. Rediscovery preserves its due time. The offer worker collects observations. Matching and review control publication.

Select work in indexed, bounded batches. Order work by due time and stable ID. Coalesce scheduled and manual requests in MongoDB. Keep daily discovery and six-hour collection. After downtime, select one overdue cycle per target.

Use a durable direct exchange named `crawler.jobs` and one durable queue named `crawler.work`. Bind the queue with `discovery` and `offer.collection`. Send a persistent message with only the job ID in its body. Keep MongoDB as the source of job state.

Start recovery at worker startup and every ten seconds. Send unsent jobs, due retries, and jobs with expired claims. Use atomic claims and the same job ID. Save the result or retry state before acknowledging the message.

Use Compose for acceptance. Use the same worker image and commands for the Kubernetes demo. Give the demo team setup instructions in the validation guide. [Scheduling decision](../../docs/adr/0002-cron-and-durable-collection.md).

## Phase 0. Research

The baseline supports manual approved intake, collection, and recovery. The worker scaffold has no queue consumer. The plan uses the decisions in [research.md](research.md).

## Phase 1. Design

1. Record the agreed Sprint 4 backend revision. Refactor the existing routes in separate changes before work on new backend behavior.
2. Add a discovery mode to the approved policy. Keep the current approval procedure and make the runtime policy read-only.
3. Persist due work and delivery state in MongoDB. Send references to the saved jobs through RabbitMQ.
4. Use one collection path for manual, scheduled, and discovered offers. Share domain admission across workers and the API.
   Classify explicit blocks before retryable responses. Save retry timing and apply the current domain budget before another request. Apply limit decreases to admission immediately. Preserve collection for existing active offers.
5. Record identity and anomaly decisions apart from observations. Use the existing public queries against approved publication records.
6. Give the partner the API contract and proof requirements. Add separate controlled and live validation procedures.

The [data model](data-model.md) gives constraints and recovery rules. The [API handoff](contracts/api.md) gives operations for the frontend. The [validation guide](quickstart.md) gives evidence steps.

## Backend refactor

Apply the module standards to catalog, monitoring, and profile. Use monitoring as the starting point and Goduit as the reference. Use `handlers`, `requests`, `services`, `repositories`, `models`, `responses`, and `assemblers` as applicable. Keep Echo setup, route registration, and authentication middleware shared. Connect concrete components in `cmd/api`. Preserve role checks, profile creation order, and ownership.

Use typed Echo v5 requests, endpoint-specific binding, and `c.Validate`. Preserve exact input rules. Keep business rules in services and MongoDB access in repositories. Use assemblers for successful responses. Map module errors through the shared Echo error handler. Preserve statuses, codes, headers, and permitted details. Use the common error shape for readiness, middleware, route, and module errors. If a baseline error lacks that shape, add the common fields.

Define interfaces in their consumer packages. Pin Mockery to `v2.53.2` and generate mocks with `EXPECT()` in those packages. Operate generation twice and compare results. Update the generated Swagger. Preserve Sprint 4 methods, successful responses, role checks, ownership, and stored data. The refactor itself requires no database migration. The collection work still requires the additive database upgrade. [Backend standards](../../docs/refactor-backend-standards.md).

## Complexity Tracking

The design requires zero constitutional exceptions. The asynchronous read model stays future work. Use configurable worker concurrency and independent domain admission for the later experiment.
