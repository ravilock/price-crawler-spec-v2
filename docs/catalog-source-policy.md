# Catalog source policy

Only a project Admin with local MongoDB administrator access can apply a live source policy.
The runtime account can read the policy but cannot change it.
The Admin must keep the approval record in `.secrets/catalog-source-approval.json`.
The Admin must keep the proposed policy in a separate file.

The proposed file is a JSON object with a `policy` object.
The `policy` object uses the fields in `catalogSourceValidation` in `infra/mongodb/schemas/catalog-source.js`.
Use `live` for `scope`.
Use lowercase for `host` and `redirect_hosts`.
Each value in `allowed_paths` is a case-sensitive path prefix.
The sample URLs must use the approved host, paths, and query parameters.

The approval record is a JSON object with `approval_id`, `admin`, `decided_at`, and `policy`.
The `policy` object must match the proposed `policy` object.
The `approval_id` must match the `approval_id` in the policy.
Use a date with a UTC offset for `decided_at`.
The approval must cover data use, retention, redirects, request limits, and blocks.
For enabled discovery, the approval must also cover the discovery mode, every entry page, and every destination.

## Discovery mode and entry pages

An enabled source must set `discovery_mode` to `category` or `store_wide`.
An absent `discovery_mode` disables discovery for the source.
An enabled source must have at least one approved value in `entry_urls`.
Each `entry_urls` value must use the approved host, paths, and query parameters.
The service reads every `entry_urls` page in both modes.
The mode selects the links that the service accepts from those pages.
The `category` mode accepts links under the entry page path.
The `store_wide` mode accepts links under any approved path.
The `allowed_paths` list limits access. It does not add pages for the service to read.
Add every page that the service must read to `entry_urls`.
The Admin must approve a separate policy for a live `store_wide` crawl.

1. Put the proposed JSON file in a local path.
2. Put the independent approval record in `.secrets/catalog-source-approval.json`.
3. Operate `make configure-catalog-sources SOURCE_FILE=<approved-local-file>` from the coordination checkout.

The runtime account reads the saved policy only.
The runtime admission uses the same path rules as the approval.
The command saves a policy audit record for each change.

For block clearance, set `clear_block` to `true` in the proposed file.
Add a `block_decision` object to the approval record.
The object must contain `source_id`, `block_id`, `action`, `admin`, and `decided_at`.
Set `action` to `clear` and use the saved block ID.
The command clears a block only after its saved retry time.
The command does not change the saved policy during block clearance.
