# Sidelines widget automation

This Playwright suite tests a local sports article widget that shows decimal odds from three fictional providers for the Lakers to beat the Warriors. Open [widget.html](widget.html) directly in a browser to try the controls. The fixture simulates provider navigation and displays tracking events under **Recorded click events**.

The written answers on quality approach, team leadership, and the launch decision are in the [submission folder](submission/).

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

## Tests selected for the assignment

| Test | What it verifies | Why it matters |
| --- | --- | --- |
| Provider click tracking | Clicks Provider B twice and checks for two `provider_click` events with the correct `providerId`, `gameId`, and widget `instanceId`. Each event has a distinct, non-empty `eventId`. | Missing, duplicate, or misattributed events can skew reporting even when the provider link appears to work. |
| Snapshot version ordering | Applies version `12` with A as the winner. Then sends version `11` and another version `12`, both with better odds for B. A keeps its `3.00` odds and **Best Value** status. | An outdated snapshot could replace current odds and make the widget recommend the wrong offer. |

The configured browser is desktop Chromium. The suite verifies the local fixture, including its simulated navigation and on-page event log.

## Additional coverage ideas

The mind map shows how to extend the suite with checks for tied **Best Value** badges, the all-invalid odds state, and provider link destinations. [NotebookLM mind map](https://notebooklm.link.google/4wmyFyeeE3Ra)

![alt text](image.png)
