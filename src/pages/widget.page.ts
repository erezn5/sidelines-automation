import type { Locator, Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const widgetUrl = pathToFileURL(resolve(__dirname, '../../widget.html')).href;
const providers = ['A', 'B', 'C'] as const;
type Provider = (typeof providers)[number];
type ProviderOdds = Record<Provider, number | string | null>;

export class WidgetPage {
  readonly matchup: MatchupSection;
  readonly localDataControls: LocalDataControlsSection;
  readonly recordedClickEvents: Locator;

  constructor(private readonly page: Page) {
    this.matchup = new MatchupSection(this.section('Lakers vs Warriors'));
    this.localDataControls = new LocalDataControlsSection(this.section('Local data controls'));
    this.recordedClickEvents = this.section('Recorded click events').getByTestId('events');
  }

  async open() {
    await this.page.goto(widgetUrl);
  }

  private section(heading: string) {
    return this.page.locator('section').filter({
      has: this.page.getByRole('heading', { name: heading, exact: true }),
    });
  }
}

// Lakers vs Warriors displays the current version, provider odds, and badges.
class MatchupSection {
  readonly oddsWidget: Locator;
  readonly bestValueBadges: Locator;
  readonly status: Locator;

  constructor(section: Locator) {
    this.oddsWidget = section.getByTestId('widget');
    this.bestValueBadges = this.oddsWidget.getByTestId('best-value');
    this.status = section.getByRole('status');
  }

  providerRow(provider: Provider) {
    return this.oddsWidget.getByTestId(`provider-${provider}`);
  }

  providerOdds(provider: Provider) {
    return this.providerRow(provider).getByTestId('odds');
  }

  providerLink(provider: Provider) {
    return this.providerRow(provider).getByRole('link', { name: 'Visit provider', exact: true });
  }
}

// Local data controls submit a new version and odds for providers A, B, and C.
class LocalDataControlsSection {
  constructor(private readonly section: Locator) {}

  async sendSnapshot(version: number, odds: ProviderOdds) {
    const values = providers.map((provider) => `${provider}=${odds[provider]}`);
    console.log(`[widget] Sending version ${version} (${values.join(', ')})`);

    await this.section.getByLabel('Version', { exact: true }).fill(String(version));
    for (const provider of providers) {
      await this.section.getByLabel(provider, { exact: true }).fill(String(odds[provider] ?? ''));
    }
    await this.section.getByRole('button', { name: 'Send snapshot', exact: true }).click();
  }

  async reset() {
    await this.section.getByRole('button', { name: 'Reset', exact: true }).click();
  }
}
