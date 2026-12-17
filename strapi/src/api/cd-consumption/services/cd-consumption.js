'use strict';

/**
 * cd-consumption service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::cd-consumption.cd-consumption');
