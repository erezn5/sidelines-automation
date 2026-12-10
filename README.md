# Sidelines widget automation

This Playwright suite tests a local sports article widget that shows decimal odds from three fictional providers for the Lakers to beat the Warriors. Open [widget.html](widget.html) directly in a browser to try the controls. The fixture simulates provider navigation and displays tracking events under **Recorded click events**.

For an assignment walkthrough, upload this README as a source in NotebookLM and use the [mind map guide below](#notebooklm-mind-map).

## Run the tests

From the repository root, install the dependencies and Chromium, then run the widget suite.

```sh
npm ci
npx playwright install chromium
npx playwright test tests/widget.spec.ts --reporter=list,html
```

The list reporter prints test results and snapshot logs in the terminal. Run `npx playwright show-report` to open the HTML report.

## Page object

[`WidgetPage`](src/pages/widget.page.ts) opens the local fixture and groups Playwright locators and actions by the headings on the page. The assertions live in [widget.spec.ts](tests/widget.spec.ts). Before each test, the spec opens the fixture and clicks **Reset** to restore version `1`, the starting odds, and an empty event list.

| Page section | Page object | What it exposes |
| --- | --- | --- |
| Lakers vs Warriors | `matchup` | Provider rows, displayed odds, **Best Value** badges, provider links, and update status. |
| Local data controls | `localDataControls` | `sendSnapshot(version, odds)` fills the version and all three odds fields, then clicks **Send snapshot**. `reset()` clicks **Reset**. Pass `null` to leave an odds field blank. |
| Recorded click events | `recordedClickEvents` | The visible JSON output used to verify simulated click tracking. |

For example, a test can submit version `2` after reset and check the odds shown for Provider C.

```ts
await widgetPage.localDataControls.sendSnapshot(2, { A: 1, B: 2, C: 3 });
await expect(widgetPage.matchup.providerOdds('C')).toHaveText('3.00');
```

## What the tests verify

| Test | What it does and checks |
| --- | --- |
| Tied Best Value | Sends `2.20` for A and B and `1.0` for C. A and B each get a badge, and C shows `--`. Valid decimal odds are finite numbers greater than `1`. |
| All odds unavailable | Starts with one badge, then submits `1`, the text `Infinity`, and a blank field. All three rows show `--`, and the existing highlight clears. |
| Snapshot version ordering | Applies version `12` with A as the winner. Then sends version `11` and another version `12`, both with better odds for B. Both submissions are ignored, and A keeps its `3.00` odds and Best Value status. |
| Provider links | Checks the link for each provider against the fixture URL `https://sportsbook.example/bet` and verifies the provider ID, game ID `g1`, and `source=widget` query parameter. |
| Click tracking | Clicks Provider B twice and checks for two `provider_click` events. Both events have the correct `providerId`, `gameId`, and widget `instanceId`, and each has a distinct, non-empty `eventId`. |

The configured browser is desktop Chromium. The suite verifies the local fixture, including its simulated navigation and on-page event log.

## NotebookLM mind map

On a computer, create a notebook, upload this README as a Markdown source, and select **Mind Map**. Open the generated map in **Studio** and walk through the four topics below in order. [NotebookLM Mind Map guide](https://support.google.com/gemininotebook/answer/16212283)

### 1. Quality approach

- **Product flow.** Providers send versioned odds snapshots. The widget accepts newer versions and highlights the highest valid odds, including ties. Readers follow provider links, and each click produces a tracking event.
- **Risks.** Prioritize stale or incorrect odds, broken provider links, and missing, duplicate, or misattributed tracking. Check widget isolation and odds readability on representative partner pages and mobile widths.
- **Test strategy.** Use component tests for odds and versions, integration tests for reconnects and downstream tracking, and browser tests for reader journeys. Confirm supported environments, access to staging data and logs, and recovery options with Product and Engineering.
- **Release evidence.** Require passing critical journeys, investigated failures, reconciled tracking, and a demonstrated rollback or partner-level widget disable.

### 2. Automation and the two selected tests

- **Snapshot version ordering.** Apply version `12`, then send `11` and another `12` with odds that would make B the winner. A keeps its odds and **Best Value** status. This matters because an out-of-order update could change which offer the widget recommends.
- **Provider click tracking.** Click B twice and verify two `provider_click` events with the right provider, game, and widget instance, plus distinct event IDs. This matters because tracking errors can skew partner reporting even when the link appears to work.
- **Scope.** These tests show how the local fixture handles snapshots and simulated clicks. The wider launch decision requires staging evidence for reconnects, partner embeds, and downstream reporting.

### 3. Three-week QA plan

| Week | QA engineers | QA lead |
| --- | --- | --- |
| 1. Discovery and setup | QA 1 owns odds and versioning. QA 2 owns provider links, tracking, mobile, and partner embeds. | Prioritize risks, agree on test data, and build the initial automation. |
| 2. Execution | Expand integration tests and exploratory coverage for each area. | Implement complex scenarios, review tests, and make time for defect investigation and retesting. |
| 3. Release readiness | Run targeted regression, validate fixes, and investigate flaky tests. | Rehearse recovery, review monitoring with Engineering, and present the release recommendation. |

The lead spends roughly 70% of the time hands-on and uses short daily triage and stakeholder updates to keep the work moving.

### 4. Decision 48 hours before launch

**Recommendation.** Hold the widget launch. In the assignment scenario, staging showed version `11` after reconnecting and receiving `12` followed by `11` in all three attempts. The team has yet to demonstrate rollback or partner-level disable.

| Available time | Priority |
| --- | --- |
| Backend engineer, 4 hours | Spend 3 hours on the reconnect defect and 1 hour tracing duplicate tracking downstream. |
| QA engineer 1, 6 hours | Reproduce the reconnect issue, collect evidence, and verify the fix and version regression. |
| QA engineer 2, 6 hours | Spend 3 hours on tracking with two widgets, 2 hours investigating the four intermittent failures, and 1 hour checking odds readability at 360 px. |
| QA lead, 4 hours | Spend 2 hours rehearsing recovery, 1 hour supporting triage, and 1 hour aligning stakeholders on the decision. |

Trace the two requests with the same event ID through to reporting. HTTP `200` confirms request acceptance, so the reporting count still needs verification. Review first-run failure artifacts and assess the mobile overlap on supported widths. Revisit the decision once reconnect behavior is correct, tracking is verified or mitigated, and recovery has been rehearsed. A limited rollout is an option if the affected widget can be safely isolated.

**Practice prompt for NotebookLM Chat.** “Walk me through the four assignment topics. For each, ask me one interview question about what I chose, why it mattered, and what evidence would change my decision.”
