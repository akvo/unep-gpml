import type { Schema, Attribute } from '@strapi/strapi';

export interface CdBlocksChart extends Schema.Component {
  collectionName: 'components_cd_blocks_charts';
  info: {
    displayName: 'Chart';
    description: 'A preset chart whose data comes from the map layers';
    icon: 'chartPie';
  };
  attributes: {
    chart: Attribute.Enumeration<
      [
        'ImportExportValueChart',
        'ImportExportTonnesChart',
        'ImportExportPieCharts',
        'WasteCharts'
      ]
    > &
      Attribute.Required;
  };
}

export interface CdBlocksCustomChart extends Schema.Component {
  collectionName: 'components_cd_blocks_custom_charts';
  info: {
    displayName: 'Custom chart';
    description: 'A chart whose data and settings are edited here. Two half-width charts in a row sit side by side';
    icon: 'chartBubble';
  };
  attributes: {
    width: Attribute.Enumeration<['full', 'half']> &
      Attribute.DefaultTo<'full'>;
    chart: Attribute.Component<'country-dashboard.chart-definition'> &
      Attribute.Required;
  };
}

export interface CdBlocksGenericTradeText extends Schema.Component {
  collectionName: 'components_cd_blocks_generic_trade_texts';
  info: {
    displayName: 'Generic trade text';
    description: 'Trade text from the Plastic Trade category template, with values calculated per country';
    icon: 'magic';
  };
  attributes: {
    showTrends: Attribute.Boolean & Attribute.DefaultTo<false>;
  };
}

export interface CdBlocksHeading extends Schema.Component {
  collectionName: 'components_cd_blocks_headings';
  info: {
    displayName: 'Heading';
    description: 'Sub-heading inside a section';
    icon: 'heading';
  };
  attributes: {
    text: Attribute.String & Attribute.Required;
  };
}

export interface CdBlocksInsightCards extends Schema.Component {
  collectionName: 'components_cd_blocks_insight_cardss';
  info: {
    displayName: 'Insight cards';
    description: 'Grid of headed insights (Life Cycle Insights)';
    icon: 'apps';
  };
  attributes: {
    items: Attribute.Component<'country-dashboard.lifecycle-item', true>;
  };
}

export interface CdBlocksKeyTrends extends Schema.Component {
  collectionName: 'components_cd_blocks_key_trendss';
  info: {
    displayName: 'Key trends';
    description: 'Highlighted list of key trends';
    icon: 'bulletList';
  };
  attributes: {
    title: Attribute.String;
    items: Attribute.Component<'country-dashboard.list-item', true>;
  };
}

export interface CdBlocksProductsTable extends Schema.Component {
  collectionName: 'components_cd_blocks_products_tables';
  info: {
    displayName: 'Products table';
    description: 'Table of top product categories ({{country}} is replaced in the title)';
    icon: 'grid';
  };
  attributes: {
    title: Attribute.String & Attribute.Required;
    rows: Attribute.Component<'country-dashboard.table-row', true>;
    sourceLabel: Attribute.String & Attribute.DefaultTo<'WTO 2023'>;
    sourceUrl: Attribute.String & Attribute.DefaultTo<'https://www.wto.org/'>;
  };
}

export interface CdBlocksTextWithChart extends Schema.Component {
  collectionName: 'components_cd_blocks_text_with_charts';
  info: {
    displayName: 'Text with chart';
    description: 'Text next to a chart: set a custom chart, or pick a preset';
    icon: 'layout';
  };
  attributes: {
    content: Attribute.RichText;
    customChart: Attribute.Component<'country-dashboard.chart-definition'>;
    chart: Attribute.Enumeration<
      [
        'ImportExportValueChart',
        'ImportExportTonnesChart',
        'ImportExportPieCharts',
        'WasteCharts'
      ]
    >;
    layout: Attribute.Enumeration<['textBesideChart', 'narrowTextWideChart']> &
      Attribute.DefaultTo<'textBesideChart'>;
  };
}

export interface CdBlocksText extends Schema.Component {
  collectionName: 'components_cd_blocks_texts';
  info: {
    displayName: 'Text';
    description: 'Rich text paragraph(s)';
    icon: 'align-left';
  };
  attributes: {
    content: Attribute.RichText & Attribute.Required;
    spacingBelow: Attribute.Enumeration<['none', 'large']> &
      Attribute.DefaultTo<'none'>;
  };
}

export interface CdBlocksTwoColumns extends Schema.Component {
  collectionName: 'components_cd_blocks_two_columnss';
  info: {
    displayName: 'Two columns';
    description: 'Two text columns side by side';
    icon: 'grid';
  };
  attributes: {
    left: Attribute.RichText;
    right: Attribute.RichText;
    layout: Attribute.Enumeration<['twoColumnText', 'twoCols']> &
      Attribute.DefaultTo<'twoColumnText'>;
  };
}

export interface CountryDashboardChartDefinition extends Schema.Component {
  collectionName: 'components_country_dashboard_chart_definitions';
  info: {
    displayName: 'ChartDefinition';
    description: 'A chart built in Strapi. Data: paste from Excel (first row = series names, then one row per category)';
  };
  attributes: {
    title: Attribute.String;
    subtitle: Attribute.String;
    chartType: Attribute.Enumeration<
      ['bar', 'stackedBar', 'line', 'pie', 'donut']
    > &
      Attribute.Required &
      Attribute.DefaultTo<'bar'>;
    data: Attribute.Text & Attribute.Required;
    yAxisLabel: Attribute.String;
    unit: Attribute.String;
    decimals: Attribute.Integer &
      Attribute.SetMinMax<{
        min: 0;
        max: 6;
      }> &
      Attribute.DefaultTo<1>;
    thousandsSeparator: Attribute.Boolean & Attribute.DefaultTo<true>;
    colors: Attribute.String;
    legendPosition: Attribute.Enumeration<['top', 'bottom', 'none']> &
      Attribute.DefaultTo<'bottom'>;
    titleStyle: Attribute.Enumeration<['bold', 'heavy', 'light']> &
      Attribute.DefaultTo<'bold'>;
    titleWrap: Attribute.Enumeration<['mobile', 'always', 'never']> &
      Attribute.DefaultTo<'mobile'>;
    titlePosition: Attribute.Enumeration<['top', 'bottom']> &
      Attribute.DefaultTo<'top'>;
    height: Attribute.Integer &
      Attribute.SetMinMax<{
        min: 200;
        max: 1000;
      }> &
      Attribute.DefaultTo<440>;
    mobileHeight: Attribute.Integer &
      Attribute.SetMinMax<{
        min: 200;
        max: 1000;
      }>;
    sourceLabel: Attribute.String;
    sourceUrl: Attribute.String;
  };
}

export interface CountryDashboardLifecycleItem extends Schema.Component {
  collectionName: 'components_country_dashboard_lifecycle_items';
  info: {
    displayName: 'LifecycleItem';
    description: '';
  };
  attributes: {
    heading: Attribute.String;
    text: Attribute.RichText;
    policyOpportunities: Attribute.Component<
      'country-dashboard.list-item',
      true
    >;
  };
}

export interface CountryDashboardListItem extends Schema.Component {
  collectionName: 'components_country_dashboard_list_items';
  info: {
    displayName: 'ListItem';
    description: '';
  };
  attributes: {
    text: Attribute.Text & Attribute.Required;
  };
}

export interface CountryDashboardTableRow extends Schema.Component {
  collectionName: 'components_country_dashboard_table_rows';
  info: {
    displayName: 'TableRow';
    description: 'A category heading or a product line of a products table';
  };
  attributes: {
    rowType: Attribute.Enumeration<['category', 'product']> &
      Attribute.Required &
      Attribute.DefaultTo<'product'>;
    hsCode: Attribute.String;
    description: Attribute.String & Attribute.Required;
    value: Attribute.Decimal;
  };
}

export interface ValuePerCountryValuePerCountry extends Schema.Component {
  collectionName: 'components_value_per_country_value_per_countries';
  info: {
    displayName: 'ValuePerCountry';
    description: '';
  };
  attributes: {
    CountryName: Attribute.String;
    Value: Attribute.Decimal;
    Year: Attribute.String;
    City: Attribute.String;
    CountryCode: Attribute.String;
  };
}

declare module '@strapi/types' {
  export module Shared {
    export interface Components {
      'cd-blocks.chart': CdBlocksChart;
      'cd-blocks.custom-chart': CdBlocksCustomChart;
      'cd-blocks.generic-trade-text': CdBlocksGenericTradeText;
      'cd-blocks.heading': CdBlocksHeading;
      'cd-blocks.insight-cards': CdBlocksInsightCards;
      'cd-blocks.key-trends': CdBlocksKeyTrends;
      'cd-blocks.products-table': CdBlocksProductsTable;
      'cd-blocks.text-with-chart': CdBlocksTextWithChart;
      'cd-blocks.text': CdBlocksText;
      'cd-blocks.two-columns': CdBlocksTwoColumns;
      'country-dashboard.chart-definition': CountryDashboardChartDefinition;
      'country-dashboard.lifecycle-item': CountryDashboardLifecycleItem;
      'country-dashboard.list-item': CountryDashboardListItem;
      'country-dashboard.table-row': CountryDashboardTableRow;
      'value-per-country.value-per-country': ValuePerCountryValuePerCountry;
    }
  }
}
