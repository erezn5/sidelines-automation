import { test, expect } from '@playwright/test';
import { WidgetPage } from '../src/pages/widget.page';

const providers = ['A', 'B', 'C'] as const;
let widgetPage: WidgetPage;

test.beforeEach(async ({ page }) => {
  widgetPage = new WidgetPage(page);
  await widgetPage.open();
  await widgetPage.localDataControls.reset();
});

// Assignment highlight. Missing, duplicate, or misattributed clicks can skew reporting.
test('records one provider_click event with a unique ID for each click', async () => {
  const { matchup, recordedClickEvents } = widgetPage;
  await expect(recordedClickEvents).toHaveText('[]');
  await expect(matchup.oddsWidget).toHaveAttribute('data-instance-id', /\S/);
  const instanceId = await matchup.oddsWidget.getAttribute('data-instance-id');

  const providerLink = matchup.providerLink('B');
  await providerLink.click();
  await providerLink.click();
  await expect(matchup.status).toHaveText('Simulated navigation to Provider B');

  const events = JSON.parse(await recordedClickEvents.innerText());
  const expectedEvent = {
    event: 'provider_click',
    providerId: 'B',
    gameId: 'g1',
    instanceId,
    eventId: expect.stringMatching(/\S/),
  };
  expect(events).toEqual([expectedEvent, expectedEvent]);

  const [firstClick, secondClick] = events;
  expect(firstClick.eventId).not.toBe(secondClick.eventId);
});

// Assignment highlight. An out-of-order update could show readers the wrong Best Value offer.
test('older or equal version does not replace displayed data', async () => {
  const { localDataControls, matchup } = widgetPage;
  const expectedVersion = 12;
  await localDataControls.sendSnapshot(expectedVersion, { A: 3.0, B: 2.0, C: null });
  await expect(matchup.status).toHaveText(`Displaying version ${expectedVersion}`);
  await expect(matchup.providerOdds('A')).toHaveText('3.00');
  await expect(matchup.providerOdds('C')).toHaveText('--');

  for (const version of [expectedVersion - 1, expectedVersion]) {
    await localDataControls.sendSnapshot(version, { A: 1.5, B: 4.0, C: null });
    await expect(matchup.status).toHaveText(`Snapshot ignored; displaying version ${expectedVersion}`);

    const displayedVersion = await matchup.oddsWidget.getAttribute('data-version');
    console.log(`[widget] Expected data-version ${expectedVersion}, displayed ${displayedVersion}`);

    await expect(matchup.oddsWidget).toHaveAttribute('data-version', String(expectedVersion));
    await expect(matchup.providerOdds('A')).toHaveText('3.00');
    await expect(matchup.providerRow('A')).toHaveAttribute('data-best', 'true');
  }
});

test('Best Value marks all tied winners, ignores invalid odds', async () => {
  const { localDataControls, matchup } = widgetPage;
  await localDataControls.sendSnapshot(2, { A: 2.2, B: 2.2, C: 1.0 });

  await expect(matchup.bestValueBadges).toHaveCount(2);
  await expect(matchup.providerRow('A')).toHaveAttribute('data-best', 'true');
  await expect(matchup.providerRow('B')).toHaveAttribute('data-best', 'true');
  await expect(matchup.providerOdds('C')).toHaveText('--');
});

test('shows unavailable odds and clears Best Value when all odds are invalid', async () => {
  const { localDataControls, matchup } = widgetPage;
  await expect(matchup.bestValueBadges).toHaveCount(1);

  await localDataControls.sendSnapshot(2, { A: 1, B: 'Infinity', C: null });

  await expect(matchup.bestValueBadges).toHaveCount(0);
  for (const provider of providers) {
    await expect(matchup.providerOdds(provider)).toHaveText('--');
    await expect(matchup.providerRow(provider)).toHaveAttribute('data-best', 'false');
  }
});

test('each provider links to the sportsbook with the correct provider and game', async () => {
  const { matchup } = widgetPage;

  for (const provider of providers) {
    const href = await matchup.providerLink(provider).getAttribute('href');
    const url = new URL(href ?? '');

    expect(url.origin + url.pathname).toBe('https://sportsbook.example/bet');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      provider,
      game: 'g1',
      source: 'widget',
    });
  }
});