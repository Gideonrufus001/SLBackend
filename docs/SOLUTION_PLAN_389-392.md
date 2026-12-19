# Solution plan: issues #389 to #392

How each issue would be solved. This document only describes the approach; no spec files are changed here.

**Finding:** all four controllers already have a `.spec.ts` file in this repo, so the issues' premise ("has no spec") is out of date. The work left is closing the gaps against the issues' two requirements: every route delegates to the mocked service, and at least one test checks the guard and role metadata so removing `@UseGuards` or `@Roles` fails a test.

Tests use Jest (`npm test`). The pattern to follow is the guard-metadata block in `moderation.controller.spec.ts`: `Reflect.getMetadata(GUARDS_METADATA, ...)` for guards and `Reflect.getMetadata(ROLES_KEY, ...)` for roles.

## #389: `ExamsController` (`src/modules/exams/exams.controller.spec.ts`, 101 lines)

Covered: `createOrUpdateExam` and `deleteExam` delegation, their `INSTRUCTOR`/`ADMIN` role metadata, and a 403 for a non-owner instructor.

Gaps:
- **Delegation:** `getExamsByCourse` (`GET course/:courseId`), `getEligibility` (`GET :id/eligibility`), `submit` (`POST :id/submit`) and `getHistory` (`GET :id/history`) have no tests. Assert each calls the service with the right user id and params.
- **Guards:** assert `JwtAuthGuard` on the eligibility, submit and history handlers, and `JwtAuthGuard` plus `RolesGuard` on create and delete. The existing role checks use a `roles` string key, so switch to the exported `ROLES_KEY`.
- **Open route:** note whether `GET course/:courseId` is intentionally public (it has no guard), and assert that explicitly.

## #390: `ModerationController` (`src/modules/moderation/moderation.controller.spec.ts`, 75 lines)

Covered: delegation for all three routes, default and coerced pagination, `JwtAuthGuard` on the class, `RolesGuard` and `ADMIN` on the dashboard and resolve handlers, and no extra guard on `createFlag`.

Gaps: essentially none. Optionally add a test that resolving an unknown flag id propagates the service's `NotFoundException`. The issue can likely be closed as already done.

## #391: `PayoutsController` (`src/modules/payouts/payouts.controller.spec.ts`, 124 lines)

Covered: `ADMIN` role metadata on `createPayout` and `updatePayoutStatus`, 403 for a student on both, and the admin success path.

Gaps:
- **Delegation:** the instructor payouts list (`GET instructor/:instructorId`) and statement (`GET instructor/:instructorId/statement`) have no tests. Assert the service call, including that an instructor can read only their own id.
- **Guards:** assert `JwtAuthGuard` on all four handlers and `RolesGuard` on the two admin handlers, not just the roles.

## #392: `BackupsController` (`src/modules/backups/backups.controller.spec.ts`, 167 lines)

Covered: delegation for all seven routes (export, versions, version by number, status, download, list, scheduled run).

Gaps:
- **Guards (the main gap):** none are asserted. Add checks that the class has `JwtAuthGuard` and `RolesGuard` and `INSTRUCTOR`/`ADMIN` roles, and that `runScheduledBackups` overrides the roles to `ADMIN` only.
- **Errors:** a service rejection (for example a missing backup) propagates unchanged.

## Order

1. #392 (largest gap, easy to add).
2. #389 and #391 (a few missing routes plus guard checks).
3. #390 (verify, then close).
