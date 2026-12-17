'use strict';

/**
 * cd-production service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::cd-production.cd-production');
