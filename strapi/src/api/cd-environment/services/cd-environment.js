'use strict';

/**
 * cd-environment service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::cd-environment.cd-environment');
