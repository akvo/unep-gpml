'use strict';

/**
 * cd-environment router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::cd-environment.cd-environment');
