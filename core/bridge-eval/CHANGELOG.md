# Changelog

## 1.2.0

- The three starters share one environment check. The tested agent treats statements about its host as claims, probes each need, adapts or stops, and records the result in ENVIRONMENT.json.
- `environment.mjs` checks that the record is complete.
- Plans can name `needs`. Existing plans still work, and their `activation` text appears as a claim to check.
- The orders to close and reopen Codex and to change its permissions are gone.
- A repeated activation or permission pause goes back to the session once, then ends the attempt as REVIEW.
- Assessments can classify a defect of the test itself as `test`.
- The folder handoff creates the Git baseline.
- The evaluator revision covers the folder handoff and the environment check.
