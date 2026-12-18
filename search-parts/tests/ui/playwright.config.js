const { defineConfig } = require('@playwright/test');
const path = require('node:path');

module.exports = defineConfig({
    testDir: __dirname,
    testMatch: '**/*.spec.js',
    outputDir: path.resolve(__dirname, '../../test-results'),
    workers: 1,
    use: {
        browserName: 'chromium',
        trace: 'retain-on-failure'
    }
});
