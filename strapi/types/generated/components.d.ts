import type { Schema, Attribute } from '@strapi/strapi';

export interface CdBlocksChart extends Schema.Component {
  collectionName: 'components_cd_blocks_charts';
  info: {
    displayName: 'Chart';
    description: 'One of the dashboard charts';
    icon: 'chartPie';
  };
  attributes: {
    chart: Attribute.Enumeration<
      [
        'ProductionChart',
        'ImportExportValueChart',
        'ImportExportTonnesChart',
        'ImportExportPieCharts',
        'TradingPartnersChart',
        'TradeCompositionCharts',
        'TopImportsTable',
        'TopExportsTable',
        'ConsumptionChart',
        'WasteCharts'
      ]
    > &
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

export interface CdBlocksTextWithChart extends Schema.Component {
  collectionName: 'components_cd_blocks_text_with_charts';
  info: {
    displayName: 'Text with chart';
    description: 'Text next to a chart';
    icon: 'layout';
  };
  attributes: {
    content: Attribute.RichText;
    chart: Attribute.Enumeration<
      [
        'ProductionChart',
        'ImportExportValueChart',
        'ImportExportTonnesChart',
        'ImportExportPieCharts',
        'TradingPartnersChart',
        'TradeCompositionCharts',
        'TopImportsTable',
        'TopExportsTable',
        'ConsumptionChart',
        'WasteCharts'
      ]
    > &
      Attribute.Required;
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
      'cd-blocks.generic-trade-text': CdBlocksGenericTradeText;
      'cd-blocks.heading': CdBlocksHeading;
      'cd-blocks.insight-cards': CdBlocksInsightCards;
      'cd-blocks.key-trends': CdBlocksKeyTrends;
      'cd-blocks.text-with-chart': CdBlocksTextWithChart;
      'cd-blocks.text': CdBlocksText;
      'cd-blocks.two-columns': CdBlocksTwoColumns;
      'country-dashboard.lifecycle-item': CountryDashboardLifecycleItem;
      'country-dashboard.list-item': CountryDashboardListItem;
      'value-per-country.value-per-country': ValuePerCountryValuePerCountry;
    }
  }
}
