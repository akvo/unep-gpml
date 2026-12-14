#!/usr/bin/env node
'use strict';

/**
 * Migrates the custom country dashboard texts from the frontend JSON files
 * (frontend/public/data/countries/*.json) into the CD_* Strapi content types,
 * as blocks that reproduce the current section layouts.
 *
 * With --generic-from, the GENERIC entries are also seeded from the Category
 * text templates of that Strapi (English only).
 *
 * Entries are upserted by countryCode and published, so the script can be
 * re-run safely. Chart data stays in the JSON files.
 *
 * Usage:
 *   node scripts/migrate-country-dashboard.js --url http://localhost:1339 --token <API_TOKEN>
 *     [--data-dir ../frontend/public/data/countries] [--only IND,JPN] [--dry-run]
 *     [--generic-from https://unep-gpml.akvotest.org/strapi]
 */

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2).reduce((acc, arg, i, all) => {
  if (arg.startsWith('--')) {
    const next = all[i + 1];
    acc[arg.slice(2)] = next && !next.startsWith('--') ? next : true;
  }
  return acc;
}, {});

const STRAPI_URL = (args.url || process.env.STRAPI_URL || '').replace(/\/$/, '');
const TOKEN = args.token || process.env.STRAPI_TOKEN;
const DATA_DIR = path.resolve(
  args['data-dir'] || path.join(__dirname, '../../frontend/public/data/countries')
);
const ONLY = args.only ? String(args.only).split(',') : null;
const DRY_RUN = Boolean(args['dry-run']);
const GENERIC_FROM = args['generic-from']
  ? String(args['generic-from']).replace(/\/$/, '')
  : null;
const GENERIC_CODE = 'GENERIC';

// Category (by categoryId) whose text template seeds each GENERIC entry
const GENERIC_SOURCES = {
  'industry-and-trade': { api: 'cd-trade' },
  'waste-management': { api: 'cd-waste-management' },
  'environmental-impact': { api: 'cd-environment' },
};

const listItems = (items) => (items || []).map((text) => ({ text }));

// Block builders (cd-blocks.* components)
const textBlock = (content, spacingBelow = 'none') => ({ __component: 'cd-blocks.text', content, spacingBelow });
const heading = (value) => ({ __component: 'cd-blocks.heading', text: value });
const keyTrends = (title, items) => ({ __component: 'cd-blocks.key-trends', title, items: listItems(items) });
const chart = (name) => ({ __component: 'cd-blocks.chart', chart: name });
const textWithChart = (content, name, layout) => ({
  __component: 'cd-blocks.text-with-chart',
  content,
  chart: name,
  layout,
});
const twoColumns = (left, right, layout) => ({
  __component: 'cd-blocks.two-columns',
  left,
  right: right || null,
  layout,
});

// Same split as the dashboard's Environment section: at the second <h4>, else halfway
const splitEnvironmentContent = (html) => {
  const secondH4 = html.indexOf('<h4', html.indexOf('<h4') + 1);
  if (secondH4 !== -1) {
    return [html.slice(0, secondH4).trim(), html.slice(secondH4).trim()];
  }
  const parts = html.split('</p>');
  const half = Math.ceil(parts.length / 2);
  return [parts.slice(0, half).join('</p>') + '</p>', parts.slice(half).join('</p>')];
};

// JSON section key -> Strapi API id + the blocks that reproduce the current layout
const SECTIONS = {
  production: {
    api: 'cd-production',
    blocks: (s) => {
      if (s.content && s.chartData) {
        return [textWithChart(s.content, 'ProductionChart', 'textBesideChart')];
      }
      return [s.content && textBlock(s.content), s.chartData && chart('ProductionChart')];
    },
  },
  trade: {
    api: 'cd-trade',
    blocks: (s) => [
      s.keyTrends && keyTrends('Key Trade Trends', s.keyTrends),
      { __component: 'cd-blocks.generic-trade-text', showTrends: !s.summary },
      s.summary && textBlock(s.summary),
      chart('ImportExportValueChart'),
      chart('ImportExportTonnesChart'),
      chart('ImportExportPieCharts'),
      heading('Top Trading Partners'),
      s.tradingPartners
        ? textWithChart(s.tradingPartners, 'TradingPartnersChart', 'narrowTextWideChart')
        : chart('TradingPartnersChart'),
      s.productCategories && heading('Top Product Categories'),
      s.productCategories && textBlock(s.productCategories, 'large'),
      chart('TradeCompositionCharts'),
      chart('TopImportsTable'),
      chart('TopExportsTable'),
    ],
  },
  consumption: {
    api: 'cd-consumption',
    blocks: (s, countryCode) => [
      s.content && textBlock(s.content),
      countryCode !== 'JPN' && chart('ConsumptionChart'),
    ],
  },
  wasteManagement: {
    api: 'cd-waste-management',
    blocks: (s) => [
      s.keyTrends && keyTrends('Key trends', s.keyTrends),
      chart('WasteCharts'),
      s.content && twoColumns(s.content, s.contentRight, 'twoColumnText'),
    ],
  },
  environment: {
    api: 'cd-environment',
    blocks: (s) => [
      s.keyTrends && keyTrends('Key trends', s.keyTrends),
      s.content && twoColumns(...splitEnvironmentContent(s.content), 'twoCols'),
    ],
  },
  lifeCycleInsights: {
    api: 'cd-lifecycle',
    blocks: (s) => [
      {
        __component: 'cd-blocks.insight-cards',
        items: (s.sections || []).map((item) => ({
          heading: item.heading,
          text: item.text,
          policyOpportunities: listItems(item.policyOpportunities),
        })),
      },
    ],
  },
};

const request = async (method, url, body) => {
  const res = await fetch(`${STRAPI_URL}/api/${url}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(json.error || json)}`);
  }
  return json;
};

const upsert = async (api, countryCode, data) => {
  const query = `filters[countryCode][$eq]=${encodeURIComponent(countryCode)}&publicationState=preview`;
  const existing = await request('GET', `${api}s?${query}`);
  const payload = { data: { ...data, countryCode, publishedAt: new Date().toISOString() } };
  const id = existing.data?.[0]?.id;
  if (id) {
    await request('PUT', `${api}s/${id}`, payload);
    return 'updated';
  }
  await request('POST', `${api}s`, payload);
  return 'created';
};

const hasContent = (section) =>
  section && Object.values(section).some((v) => (Array.isArray(v) ? v.length : v));

const migrateGeneric = async () => {
  const res = await fetch(`${GENERIC_FROM}/api/categories?locale=en&pagination[pageSize]=100`);
  if (!res.ok) throw new Error(`GET categories from ${GENERIC_FROM} -> ${res.status}`);
  const categories = (await res.json()).data || [];

  let failures = 0;
  for (const [categoryId, { api }] of Object.entries(GENERIC_SOURCES)) {
    const category = categories.find((c) => c.attributes.categoryId === categoryId);
    const textTemplate = category?.attributes?.textTemplate;
    if (!textTemplate?.template) {
      console.log(`${GENERIC_CODE} ${api}: skipped (no template on category ${categoryId})`);
      continue;
    }
    if (DRY_RUN) {
      console.log(`${GENERIC_CODE} ${api}: would upsert from category ${categoryId}`);
      continue;
    }
    try {
      const result = await upsert(api, GENERIC_CODE, {
        blocks: [textBlock(textTemplate.template)],
        placeholders: textTemplate.placeholders || [],
      });
      console.log(`${GENERIC_CODE} ${api}: ${result} from category ${categoryId}`);
    } catch (err) {
      failures += 1;
      console.error(`${GENERIC_CODE} ${api}: FAILED ${err.message}`);
    }
  }
  return failures;
};

const main = async () => {
  if (!DRY_RUN && (!STRAPI_URL || !TOKEN)) {
    console.error('Missing --url and/or --token (or STRAPI_URL / STRAPI_TOKEN env vars)');
    process.exit(1);
  }

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .filter((f) => !ONLY || ONLY.includes(path.basename(f, '.json')));

  let failures = 0;
  for (const file of files) {
    const countryCode = path.basename(file, '.json');
    const { text = {} } = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));

    for (const [key, { api, blocks }] of Object.entries(SECTIONS)) {
      if (!hasContent(text[key])) {
        console.log(`${countryCode} ${api}: skipped (no content)`);
        continue;
      }
      if (DRY_RUN) {
        console.log(`${countryCode} ${api}: would upsert`);
        continue;
      }
      try {
        const result = await upsert(api, countryCode, {
          blocks: blocks(text[key], countryCode).filter(Boolean),
        });
        console.log(`${countryCode} ${api}: ${result}`);
      } catch (err) {
        failures += 1;
        console.error(`${countryCode} ${api}: FAILED ${err.message}`);
      }
    }
  }

  if (GENERIC_FROM) {
    failures += await migrateGeneric();
  }

  if (failures) {
    console.error(`\n${failures} section(s) failed`);
    process.exit(1);
  }
  console.log('\nDone');
};

main();
