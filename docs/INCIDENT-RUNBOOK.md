# Incident simulation runbook

## Scenario: learner progress appears complete but certificate is missing
1. Reproduce using a seeded learner and inspect `progress` and `lessons` rows for the course.
2. Check the `/api/lessons/:id/complete` request and response; confirm the learner is enrolled.
3. Compare completed lesson count with total lesson count.
4. Verify certificate row for the `(user_id, course_id)` unique pair.
5. If data is correct but certificate is absent, reproduce in a test database, fix the transaction/issuance path, and add a regression test.
6. Record request ID, timeline, root cause, impact, remediation and prevention.

## Scenario: duplicate assignment submission
- Confirm unique `(assignment_id, learner_id)` constraint.
- Return HTTP 409 on duplicate; do not blindly retry a non-idempotent insert.
- Preserve original submission and route correction through a versioned resubmission feature.

## Scenario: analytics provider unavailable
- Keep core LMS workflows available.
- Display analytics as temporarily unavailable; do not fabricate numbers.
- Restore service, verify health endpoint, then rerun aggregate request.

Use synthetic records only.
