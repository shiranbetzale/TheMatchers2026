# Meeting pair records: migration plan (not executed)

Status: **planned, not run.** The code works without this migration. It is
needed only to remove duplicate or random-id records that existed before the
change.

## Why

Before this change, one candidate pair could have more than one record in
`matches`:

- `PUT /api/matches/tracking` looked the pair up in one order only
  (`candidate = A, matchWith = B`). A request in the other order created a second
  record.
- Two requests at the same time could both find no record and both create one.

After this change, every meeting write for a pair targets one deterministic
document id, `pair__<sortedIdA>__<sortedIdB>`, inside a Firestore transaction
(`backend/services/meetingPairs.js`). Records created before the change keep
their random ids. The runtime finds them with `findPairMatchId` and updates
them, so no new duplicate is created for a pair that already has a record.

## What the migration does

For each unordered pair `{A, B}` with at least one `matches` document:

1. Collect every document where `candidate`/`matchWith` is `(A,B)` or `(B,A)`.
2. Choose the **survivor**: the document with the latest `updatedAt`, or, if no
   meeting fields are set on any of them, the earliest `createdAt`.
3. Merge the other documents into the survivor. For each field present only on a
   non-survivor, copy it over. Do not overwrite a field the survivor already has.
   Keep `offered` and `offeredAt` true if any document has them.
4. Write the merged survivor to `matches/pair__<min>__<max>` (a new document, in a
   batch or transaction), with `candidate` and `matchWith` set to the sorted pair.
5. Delete the old documents only after step 4 succeeds for that pair.

Run in batches of up to 200 pairs, with a sleep between batches. A pair that
fails is logged and skipped. Re-running is safe: the target id is fixed, so a
second run finds the merged document and does nothing new.

Records created before the rule change have no `scheduledBy`. The migration
leaves it empty; it is not backfilled from any other data. `rescheduledBy` and
`rescheduledAt` are set only by explicit reschedules after the change.

## Dry run first (required)

Before any write, count the affected data and write the list to a file:

- number of pairs with more than one record (these need merging);
- number of pairs with one random-id record (these need only a copy to the
  canonical id, or can stay as they are);
- records where `candidate === matchWith` (these should not exist; list them);
- records whose `candidate` or `matchWith` id does not match any profile.

Review the dry-run output before running step 4 or 5.

## Rollback

Keep the old documents until the new code has run in production for at least one
full meeting cycle. Rollback is then: point the code back at the old documents, and
delete the canonical copies. Deleting the old documents is a separate,
later step.

## Approval

Do not run this plan until the dry-run output has been reviewed and approved for
the QA project first, then production. The migration is outside this change.
