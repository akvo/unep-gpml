'use strict';

/**
 * cd-production router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::cd-production.cd-production');
