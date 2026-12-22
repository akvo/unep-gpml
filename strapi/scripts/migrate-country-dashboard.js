#!/usr/bin/env node
'use strict';

/**
 * Migrates the custom country dashboard texts from the frontend JSON files
 * (frontend/public/data/countries/*.json) into the CD_* Strapi content types,
 * as blocks that reproduce the current section layouts.
 *
 * With --generic-from, the GENERIC entries (template, placeholders and section
 * title used for every country) are also seeded from the Category text
 * templates of that Strapi, in each language the Category exists in.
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
const textWithChart = (content, chartDefinition, layout) => ({
  __component: 'cd-blocks.text-with-chart',
  content,
  customChart: chartDefinition,
  layout,
});
const twoColumns = (left, right, layout) => ({
  __component: 'cd-blocks.two-columns',
  left,
  right: right || null,
  layout,
});

// Same rows as the dashboard's TopProductsTable built from the WTO_tables sheet:
// the EXPORTS row separates imports from exports, "HS Code" rows are headers,
// non-numeric codes are category rows
const productRows = (wtoRows, type) => {
  const separator = wtoRows.findIndex(
    (r) => r.IMPORTS && String(r.IMPORTS).trim().toUpperCase() === 'EXPORTS'
  );
  let rows = wtoRows;
  if (separator !== -1) {
    rows = type === 'import' ? wtoRows.slice(0, separator) : wtoRows.slice(separator + 1);
  }
  return rows
    .filter((r) => r.IMPORTS != null && String(r.IMPORTS).trim() !== 'HS Code')
    .map((r) =>
      isNaN(r.IMPORTS)
        ? { rowType: 'category', description: String(r.IMPORTS).trim() }
        : {
            rowType: 'product',
            hsCode: String(r.IMPORTS),
            description: r.__EMPTY,
            value: r.__EMPTY_1 ?? null,
          }
    );
};

const productsTable = (sheets, type) => {
  const wtoRows = sheets?.WTO_tables;
  if (!wtoRows?.length) return null;
  return {
    __component: 'cd-blocks.products-table',
    title:
      type === 'import'
        ? 'Top plastic product categories imported into {{country}} in 2022'
        : 'Top plastic product categories exported from {{country}} in 2022',
    rows: productRows(wtoRows, type),
    sourceLabel: 'WTO 2023',
    sourceUrl: 'https://www.wto.org/',
  };
};

// Chart definitions (country-dashboard.chart-definition) built from the same
// sheet rows as the dashboard's chart components. Colours, sizes and title
// styles come from the chart type (see the frontend's CustomChart)
const UNCTAD_SOURCE = {
  sourceLabel: 'UNCTAD 2023',
  sourceUrl:
    'https://unctad.org/publication/global-trade-plastics-insights-first-life-cycle-trade-database',
};
const WTO_SOURCE = { sourceLabel: 'WTO 2023', sourceUrl: 'https://www.wto.org/' };
const toRows = (rows) => rows.map(([label, value, value2]) => ({ label: String(label), value, value2 }));
const round1 = (v) => parseFloat(Number(v).toFixed(1));

const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];
const tradingPartnersChart = (sheets) => {
  const rows = sheets?.['UNCTAD$partners'] || [];
  const layouts = [
    ['__EMPTY_3', ['__EMPTY_4', '__EMPTY_5', '__EMPTY_6', '__EMPTY_7', '__EMPTY_8']],
    ['__EMPTY_14', ['__EMPTY_15', '__EMPTY_16', '__EMPTY_17', '__EMPTY_18', '__EMPTY_19']],
  ];
  for (const [labelKey, regionKeys] of layouts) {
    const find = (label) =>
      rows.find((r) => r[labelKey] === label && typeof r[regionKeys[0]] === 'number');
    const importRow = find('Import of total plastics');
    const exportRow = find('Export of total plastics');
    if (!importRow && !exportRow) continue;
    const value = (row, key) => (row && row[key] != null ? round1(row[key]) : 0);
    return {
      title: 'Import and export of total plastics (2022)',
      chartType: 'stackedBar',
      valueName: 'Import of total plastics',
      value2Name: 'Export of total plastics',
      rows: toRows(
        REGIONS.map((region, i) => [
          region,
          value(importRow, regionKeys[i]),
          value(exportRow, regionKeys[i]),
        ])
      ),
      yAxisLabel: 'Value (million USD)',
      unit: 'million USD',
      ...UNCTAD_SOURCE,
    };
  }
  return null;
};

const tradeCompositionChart = (sheets, type) => {
  const rows = sheets?.WTO_pie || [];
  const separator = rows.findIndex((r) => r.Imports && String(r.Imports).trim() === 'Exports');
  let section = rows;
  if (separator !== -1) {
    section = type === 'import' ? rows.slice(0, separator) : rows.slice(separator + 1);
  }
  const slices = section
    .filter((r) => r.Imports && typeof r.__EMPTY === 'number')
    .map((r) => [r.Imports, round1(r.__EMPTY)]);
  if (!slices.length) return null;
  return {
    title:
      type === 'import'
        ? 'Import composition for {{country}}'
        : 'Export composition for {{country}}',
    subtitle: 'By material group (million USD)',
    chartType: 'donut',
    valueName: type === 'import' ? 'Import composition' : 'Export composition',
    rows: toRows(slices),
    unit: 'M$',
    ...WTO_SOURCE,
  };
};

const consumptionChart = (sheets) => {
  const row = (sheets?.['UNCTAD$value'] || []).find(
    (r) => r.Indicator && r.Indicator.toLowerCase().includes('apparent plastic consumption')
  );
  if (!row) return null;
  const years = Object.keys(row)
    .filter((k) => k !== 'Indicator' && !isNaN(k))
    .sort();
  return {
    title: 'Apparent plastic consumption (imports-exports) for {{country}}',
    chartType: 'bar',
    valueName: 'Apparent consumption',
    rows: toRows(years.map((y) => [y, row[y]])),
    yAxisLabel: 'million USD',
    unit: 'million USD',
    ...UNCTAD_SOURCE,
  };
};

const productionChart = (s) =>
  s.chartData?.length
    ? {
        title: s.chartTitle,
        chartType: 'pie',
        rows: toRows(s.chartData.map((d) => [d.name, d.value])),
        sourceLabel: s.chartSource,
        sourceUrl: s.chartSourceUrl,
      }
    : null;

const customChart = (chart, width = 'full') =>
  chart && { __component: 'cd-blocks.custom-chart', width, chart };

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
      const definition = productionChart(s);
      if (s.content && definition) {
        return [textWithChart(s.content, definition, 'textBesideChart')];
      }
      return [s.content && textBlock(s.content), customChart(definition)];
    },
  },
  trade: {
    api: 'cd-trade',
    blocks: (s, countryCode, sheets) => [
      s.keyTrends && keyTrends('Key Trade Trends', s.keyTrends),
      { __component: 'cd-blocks.generic-trade-text', showTrends: !s.summary },
      s.summary && textBlock(s.summary),
      chart('ImportExportValueChart'),
      chart('ImportExportTonnesChart'),
      chart('ImportExportPieCharts'),
      heading('Top Trading Partners'),
      s.tradingPartners
        ? textWithChart(s.tradingPartners, tradingPartnersChart(sheets), 'narrowTextWideChart')
        : customChart(tradingPartnersChart(sheets)),
      s.productCategories && heading('Top Product Categories'),
      s.productCategories && textBlock(s.productCategories, 'large'),
      customChart(tradeCompositionChart(sheets, 'import'), 'half'),
      customChart(tradeCompositionChart(sheets, 'export'), 'half'),
      productsTable(sheets, 'import'),
      productsTable(sheets, 'export'),
    ],
  },
  consumption: {
    api: 'cd-consumption',
    blocks: (s, countryCode, sheets) => [
      s.content && textBlock(s.content),
      countryCode !== 'JPN' && customChart(consumptionChart(sheets)),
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

// Languages of the site; GENERIC gets the Category template of each language
// the Category exists in (the default locale, en, first)
const GENERIC_LOCALES = ['en', 'fr', 'es'];

// Upserts the GENERIC entry of a non-default locale as a localization of the
// en entry
const upsertLocalization = async (api, locale, data) => {
  const query = `filters[countryCode][$eq]=${GENERIC_CODE}&publicationState=preview`;
  const existing = await request('GET', `${api}s?${query}&locale=${locale}`);
  const publishedAt = new Date().toISOString();
  const id = existing.data?.[0]?.id;
  if (id) {
    await request('PUT', `${api}s/${id}`, { data: { ...data, publishedAt } });
    return 'updated';
  }
  const base = await request('GET', `${api}s?${query}&locale=en`);
  const baseId = base.data?.[0]?.id;
  if (!baseId) throw new Error('no en GENERIC entry to localize');
  await request('POST', `${api}s/${baseId}/localizations`, {
    ...data,
    countryCode: GENERIC_CODE,
    locale,
    publishedAt,
  });
  return 'created';
};

const migrateGeneric = async () => {
  let failures = 0;
  for (const locale of GENERIC_LOCALES) {
    const res = await fetch(
      `${GENERIC_FROM}/api/categories?locale=${locale}&pagination[pageSize]=100`
    );
    if (!res.ok) throw new Error(`GET categories (${locale}) from ${GENERIC_FROM} -> ${res.status}`);
    const categories = (await res.json()).data || [];

    for (const [categoryId, { api }] of Object.entries(GENERIC_SOURCES)) {
      const label = `${GENERIC_CODE} ${api} (${locale})`;
      const category = categories.find((c) => c.attributes.categoryId?.trim() === categoryId);
      if (!category) {
        console.log(`${label}: skipped (no category ${categoryId} in this language)`);
        continue;
      }
      if (DRY_RUN) {
        console.log(`${label}: would upsert from category ${categoryId}`);
        continue;
      }
      const { name, textTemplate } = category.attributes;
      const data = {
        title: name,
        blocks: textTemplate?.template ? [textBlock(textTemplate.template)] : [],
        placeholdersTemplate: textTemplate?.placeholders || [],
      };
      try {
        const result =
          locale === 'en'
            ? await upsert(api, GENERIC_CODE, data)
            : await upsertLocalization(api, locale, data);
        console.log(`${label}: ${result} from category ${categoryId}`);
      } catch (err) {
        failures += 1;
        console.error(`${label}: FAILED ${err.message}`);
      }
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
    const { text = {}, sheets } = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));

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
          blocks: blocks(text[key], countryCode, sheets).filter(Boolean),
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
