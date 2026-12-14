import type { Schema, Attribute } from '@strapi/strapi';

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
      'country-dashboard.lifecycle-item': CountryDashboardLifecycleItem;
      'country-dashboard.list-item': CountryDashboardListItem;
      'value-per-country.value-per-country': ValuePerCountryValuePerCountry;
    }
  }
}
