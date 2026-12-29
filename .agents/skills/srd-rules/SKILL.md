---
name: srd-rules
description: Research, interpret, parse or implement D&D SRD 5.2.1 rules for the character creator and combat.
---

# SRD rules

1. Read the relevant rule in the official SRD 5.2.1 linked from `README.md`. Locate the actual passage and related definitions, exceptions, timing and dependencies; do not rely on memory or a different edition. Use PDF tooling if useful and check extracted text against the source when layout is ambiguous.
2. Inspect current data structures, tests and documented game behavior. Identify gaps and deliberate simplifications. Ask when a significant design choice or deviation is not specified; record necessary assumptions.
3. Model rules in focused TypeScript independent of browser rendering where practical. Preserve distinctions such as action economy, conditions, range and duration. Add project data and attribution consistent with the SRD license and README.
4. Add meaningful examples and edge-case regression tests for timing, valid and invalid options, limits and interactions relevant to the specific rule. Verify both rule behavior and UI presentation; document unsupported parts and intentional adaptations.
5. Run relevant tests plus `npm run check` and `npm run build` for code changes. Do not claim full SRD support without evidence.
