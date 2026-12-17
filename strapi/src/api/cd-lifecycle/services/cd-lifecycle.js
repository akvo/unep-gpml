'use strict';

/**
 * cd-lifecycle service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::cd-lifecycle.cd-lifecycle');
