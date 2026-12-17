'use strict';

/**
 * cd-production controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::cd-production.cd-production');
