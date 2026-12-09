# Knowledge Hub clean-up list

`clean_up_list.clj` applies the clean-up spreadsheet ("Resources on the
Knowledge Hub") and then pulls policies from LEAP.

1. Takes the rows whose `BY` is `AKVO`. The file hides the other rows; the
   script reads the hidden rows too and ignores them by this column.
2. Deletes each row's initiative, policy or resource with the app's own delete
   (`gpml.handler.detail/delete-resource`: RBAC context, related content, tags)
   and removes its translations.
3. Runs the LEAP importer (`import-policies-from-leap-api`), the same code as
   the scheduled sync. It re-creates the "Delete and Pull from API" policies
   that LEAP still lists, with new IDs, and updates the policies that changed in
   LEAP since the last sync.
4. Prints what it deleted, what the pull created and updated, and the new ID
   of every "Delete and Pull from API" policy.

The same ID can exist in several tables (e.g. 10019 is both an initiative and a
policy), so a row is deleted only when its title or URL matches the database
row. Any row that does not match, or has an unknown topic or action, stops the
run before anything is changed.

Without `--apply` the script only prints the plan. Running it again is safe:
deleted rows show as `already-deleted` and the pull only changes what LEAP
changed.

## How it runs the same locally and in production

The script always runs in the **local** backend container, with the code of
the branch checked out there, and writes to whichever database `DATABASE_URL`
names:

| Target | `DATABASE_URL` |
|---|---|
| Local | the backend container's own, `jdbc:postgresql://db/gpml?...` |
| Production | `jdbc:postgresql://unep-gpml-prod-sql-proxy:5432/gpml?...`, a cloud-sql-proxy container on the compose network |

So the code, the command and the spreadsheet are the same; only the database
differs. Nothing runs inside the production pods: they have no Leiningen, and a
second JVM could push the backend container past its 2 GiB memory limit.

The LEAP importer used is the one in the checkout. Check out the branch with
the LEAP page-size fix (`fix-leap-import-timeout`, PR #2407) until it is
merged: the code on `main` times out on LEAP's first page.

## Local

From the project top folder, with the stack up (`docker compose up -d`):

```sh
docker compose cp ~/Downloads/clean-up-list.xlsx backend:/tmp/clean-up-list.xlsx

# Plan only
docker compose exec -T backend \
  lein run -m clojure.main scripts/clean_up_list.clj /tmp/clean-up-list.xlsx

# Apply
docker compose exec -T backend \
  lein run -m clojure.main scripts/clean_up_list.clj /tmp/clean-up-list.xlsx --apply \
  | tee clean-up-local.log
```

To test against production's current data, first restore a production dump
into the local database.

## Production

Needs `cloudsql.instances.connect` on the akvo-lumen project, the production
`DATABASE_URL` (Vault `kv`, path `production/unep-gpml-hpa`, key
`database-url`), and the local stack up as above.

1. Back up the production database:

   ```sh
   gcloud sql backups create --project=akvo-lumen --instance=unep-gpml-prod \
     --description="Before Knowledge Hub clean-up list"
   ```

2. Start cloud-sql-proxy on the compose network (`unep-gpml_default`; check
   with `docker network ls`), using your Application Default Credentials
   (`gcloud auth application-default login` creates them):

   ```sh
   docker run --rm -d --name unep-gpml-prod-sql-proxy \
     --network unep-gpml_default --user "$(id -u)" \
     -v "$HOME/.config/gcloud/application_default_credentials.json:/adc.json:ro" \
     gcr.io/cloud-sql-connectors/cloud-sql-proxy:2 \
     --credentials-file=/adc.json --address=0.0.0.0 --port=5432 \
     akvo-lumen:europe-west1:unep-gpml-prod
   ```

3. Build the URL from the Vault value: keep the user, password and database,
   and replace the host with `unep-gpml-prod-sql-proxy:5432`. Read it without
   echoing it to the terminal or the shell history:

   ```sh
   read -r -s -p "Production DATABASE_URL: " PROD_DATABASE_URL; echo
   ```

4. Plan, check that it reads `Database: //unep-gpml-prod-sql-proxy:5432/gpml`
   and that the counts make sense, then apply:

   ```sh
   docker compose cp ~/Downloads/clean-up-list.xlsx backend:/tmp/clean-up-list.xlsx

   docker compose exec -T -e DATABASE_URL="$PROD_DATABASE_URL" backend \
     lein run -m clojure.main scripts/clean_up_list.clj /tmp/clean-up-list.xlsx \
     | tee clean-up-prod-plan.log

   docker compose exec -T -e DATABASE_URL="$PROD_DATABASE_URL" backend \
     lein run -m clojure.main scripts/clean_up_list.clj /tmp/clean-up-list.xlsx --apply \
     | tee clean-up-prod.log
   ```

5. Stop the proxy and forget the URL:

   ```sh
   docker rm -f unep-gpml-prod-sql-proxy
   unset PROD_DATABASE_URL
   ```

6. Open a few of the new policies listed in the log on
   https://globalplasticshub.org/policy/<id>, and check that a deleted one now
   shows "not found".

The exit code is 0 on success and 1 when the plan was blocked, a deletion
failed (the pull is then skipped) or the LEAP pull failed.

## Output

```
Database: //db/gpml (APPLY)
Rows with BY = AKVO: 342
  initiative delete           to-delete        332
  policy     delete-and-pull  already-deleted  1
  policy     delete-and-pull  to-delete        6
  resource   delete           to-delete        3
[1/341] deleted resource 10821 "Extended Producer Responsibility (EPR) Law, ..."
...
Deleted 341 rows: {"resource" 3, "initiative" 332, "policy" 6}
LEAP pull: starting
INFO :leap-api-policy-importer.page-processed {:page 0, :items 50, ...}
...
LEAP pull: completed - created 6 policies, updated 45
  created policy 10805 "Decree No. 2198/2017 - ..." https://leap.unep.org/...
  updated policies: 10086, 10089, ...
"Delete and Pull from API" rows:
  policy 10129 "California Ocean Litter Prevention Strategy" -> not in LEAP, not pulled
  policy 10155 "Decree No. 2198/2017 - ..." -> now policy 10805
```

The counts above come from the local copy of production data from 2026-12-03;
production's will differ if its data or LEAP changed since.
