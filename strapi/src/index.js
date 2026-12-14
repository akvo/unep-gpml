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
  },
};
