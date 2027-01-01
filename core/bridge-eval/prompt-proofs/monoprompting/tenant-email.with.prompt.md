GOAL

Turn the week’s building maintenance notes into one short, phone-friendly tenant email that makes it easy to tell what will affect each unit, when it will happen, what tenants need to do, and which plans are still tentative.

FLOW

input: Paste the week’s notes from the property manager and contractors below.
output: Return only the tenant email, with a subject line and body.
process: SET STATUS for each tenant-facing detail, then select and organize the updates tenants need to plan around.

MECHANICS

SET STATUS
  - include: Check what the notes explicitly confirm about the work, timing, affected units or areas, and access. If the work is confirmed but a detail is pending, label that detail where it appears. If sources conflict, use a clear resolution in the notes when available. Otherwise, say what is still unsettled if it affects tenant planning.
  - exclude: Treating a proposal, estimate, or request as confirmed, or assuming that confirmation of one detail confirms the others.
END_SET STATUS

scope: Include confirmed work that affects tenants and tentative work likely to affect their plans. Put the tentative label beside the proposed work or detail so it is visible on a quick skim.
layout: Use short, scannable blocks. Keep the affected units or areas, date and time window, expected disruption, and any tenant action together for each update. Make required actions easy to spot.
brevity: Cut internal coordination and repetition first. Keep access instructions and any details tenants need to plan around a disruption, even if the email gets longer.

rules:
  source_fidelity: Use the pasted notes for dates, times, unit scope, instructions, and commitments. If a missing detail matters for planning, state what is still unknown without guessing or promising a follow-up the notes do not support.

WEEKLY NOTES

[Paste the property manager’s and contractors’ notes here.]
