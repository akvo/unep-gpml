'use strict';

/**
 * cd-lifecycle router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::cd-lifecycle.cd-lifecycle');
