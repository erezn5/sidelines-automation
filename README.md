# Sidelines widget automation

This Playwright suite tests a local sports article widget that shows decimal odds from three fictional providers for the Lakers to beat the Warriors. Open [widget.html](widget.html) directly in a browser to try the controls. The fixture simulates provider navigation and displays tracking events under **Recorded click events**.

Explore the [QA assignment mind map in NotebookLM](https://notebooklm.link.google/4wmyFyeeE3Ra).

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
