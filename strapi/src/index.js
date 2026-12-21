'use strict';

// Country Dashboard section types the frontend reads without authentication
const COUNTRY_DASHBOARD_APIS = [
  'cd-production',
  'cd-trade',
  'cd-consumption',
  'cd-waste-management',
  'cd-environment',
  'cd-lifecycle',
];

const grantPublicRead = async (strapi) => {
  const publicRole = await strapi
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) return;

  const permissionQuery = strapi.query('plugin::users-permissions.permission');
  for (const api of COUNTRY_DASHBOARD_APIS) {
    for (const verb of ['find', 'findOne']) {
      const action = `api::${api}.${api}.${verb}`;
      const existing = await permissionQuery.findOne({
        where: { action, role: publicRole.id },
      });
      if (!existing) {
        await permissionQuery.create({ data: { action, role: publicRole.id } });
      }
    }
  }
};

// Edit views of the Country Dashboard components: the field shown as the title
// of a collapsed item, field order/width and editor-facing labels. Fields left
// out of a layout are hidden from editors but keep their stored value (layout
// options set by the migration). Applied on every start so all environments
// show the same forms.
const EDIT_VIEWS = {
  'cd-blocks.text': {
    layout: [[['content', 12]]],
  },
  'cd-blocks.text-with-chart': {
    layout: [[['content', 12]], [['customChart', 12]], [['chart', 6]]],
    labels: {
      customChart: ['Custom chart'],
      chart: ['Preset chart', 'Used when there is no custom chart'],
    },
  },
  'cd-blocks.two-columns': {
    layout: [[['left', 12]], [['right', 12]]],
  },
  'cd-blocks.products-table': {
    mainField: 'title',
    layout: [[['title', 12]], [['rows', 12]]],
  },
  'country-dashboard.list-item': {
    mainField: 'text',
    layout: [[['text', 12]]],
  },
  'country-dashboard.table-row': {
    mainField: 'description',
  },
  'country-dashboard.lifecycle-item': {
    mainField: 'heading',
  },
  'country-dashboard.chart-row': {
    mainField: 'label',
    layout: [[['label', 4], ['value', 4], ['value2', 4]]],
    labels: {
      label: ['Label', 'Bar, slice or year name'],
      value: ['Value'],
      value2: ['Second value', 'Stacked bar only'],
    },
  },
  'country-dashboard.chart-definition': {
    mainField: 'title',
    layout: [
      [['title', 6], ['chartType', 6]],
      [['valueName', 6], ['value2Name', 6]],
      [['rows', 12]],
      [['yAxisLabel', 6]],
      [['sourceLabel', 6], ['sourceUrl', 6]],
    ],
    labels: {
      title: ['Title', '{{country}} is replaced with the country name'],
      chartType: ['Chart type'],
      valueName: ['Value name', 'Legend label of the values'],
      value2Name: ['Second value name', 'Stacked bar only'],
      rows: ['Rows'],
      yAxisLabel: ['Y axis label', 'Bar charts only'],
      sourceLabel: ['Source label'],
      sourceUrl: ['Source URL'],
    },
  },
};

const configureEditViews = async (strapi) => {
  const service = strapi.plugin('content-manager').service('components');
  for (const [uid, view] of Object.entries(EDIT_VIEWS)) {
    const component = service.findComponent(uid);
    if (!component) continue;
    const configuration = await service.findConfiguration(component);
    const metadatas = { ...configuration.metadatas };
    for (const [field, [label, description = '']] of Object.entries(view.labels || {})) {
      metadatas[field] = {
        ...metadatas[field],
        edit: { ...metadatas[field]?.edit, label, description },
      };
    }
    await service.updateConfiguration(component, {
      ...configuration,
      settings: {
        ...configuration.settings,
        ...(view.mainField && { mainField: view.mainField }),
      },
      metadatas,
      layouts: {
        ...configuration.layouts,
        ...(view.layout && {
          edit: view.layout.map((row) => row.map(([name, size]) => ({ name, size }))),
        }),
      },
    });
  }
};

module.exports = {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/*{ strapi }*/) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }) {
    await grantPublicRead(strapi);
    await configureEditViews(strapi);
  },
};
