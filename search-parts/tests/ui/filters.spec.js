const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const webpack = require('webpack');

const root = path.resolve(__dirname, '../..');
const bundleDirectory = path.join(root, 'temp/ui-tests');
let bundle;
let componentCss;
let layoutCss;

test.beforeAll(async () => {
    const compiler = webpack({
        mode: 'development',
        devtool: false,
        entry: path.join(__dirname, 'filters.fixture.js'),
        output: { path: bundleDirectory, filename: 'filters.js' },
        resolve: {
            extensions: ['.js', '.css'],
            alias: { '@pnp/modern-search-extensibility$': path.join(__dirname, 'extensibility-stub.js') }
        },
        module: {
            rules: [{
                test: /\.css$/,
                use: {
                    loader: 'css-loader',
                    options: {
                        esModule: false,
                        modules: { exportOnlyLocals: true, localIdentName: '[local]' }
                    }
                }
            }]
        }
    });
    await new Promise((resolve, reject) => {
        compiler.run((error, stats) => {
            compiler.close(closeError => {
                if (error || closeError) {
                    reject(error || closeError);
                } else if (stats.hasErrors()) {
                    reject(new Error(stats.toString({ all: false, errors: true })));
                } else {
                    resolve();
                }
            });
        });
    });
    [bundle, componentCss] = await Promise.all([
        fs.readFile(path.join(bundleDirectory, 'filters.js'), 'utf8'),
        fs.readFile(path.join(root, 'lib-commonjs/components/filters/FilterCheckBoxListComponent.module.scss.css'), 'utf8')
    ]);
    const template = await fs.readFile(path.join(root, 'src/layouts/filters/vertical/vertical.html'), 'utf8');
    layoutCss = template.match(/<style>([\s\S]*?)<\/style>/)[1];
});

for (const width of [320, 640]) {
    for (const rtl of [false, true]) {
        for (const dark of [false, true]) {
            test(`radio labels do not overlap at ${width}px, ${rtl ? 'RTL' : 'LTR'}, ${dark ? 'dark' : 'light'}`, async ({ page }) => {
                await page.setViewportSize({ width, height: 900 });
                await page.route('**/*', route => {
                    if (route.request().url().startsWith('https://icons.invalid/')) {
                        return route.fulfill({
                            contentType: 'image/svg+xml',
                            body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="blue"/></svg>'
                        });
                    }
                    return route.abort();
                });
                await page.setContent('<!DOCTYPE html><html><head></head><body><main id="root"></main></body></html>');
                await page.addStyleTag({ content: `${layoutCss}\n${componentCss}` });
                await page.addScriptTag({ content: bundle });
                await page.evaluate(options => window.renderFilters(options), { rtl, dark });
                await expect(page.getByRole('radiogroup')).toHaveCount(3);

                const assertSpacing = async () => {
                    const rows = await page.locator('.filter--value').evaluateAll(elements => elements.map(row => {
                        const field = row.querySelector('.ms-ChoiceField-field');
                        const fieldBox = field.getBoundingClientRect();
                        const indicator = getComputedStyle(field, '::before');
                        const indicatorLeft = indicator.left !== 'auto'
                            ? fieldBox.left + parseFloat(indicator.left)
                            : fieldBox.right - parseFloat(indicator.right) - parseFloat(indicator.width);
                        const text = field.querySelector('[title]');
                        const range = document.createRange();
                        range.selectNodeContents(text);
                        const textBox = range.getBoundingClientRect();
                        const iconBox = row.querySelector('.ms-Icon')?.getBoundingClientRect();
                        const countBox = row.querySelector('[data-ui-test-id="filterCount"]').getBoundingClientRect();
                        return {
                            text: text.textContent,
                            indicatorLeft,
                            indicatorRight: indicatorLeft + parseFloat(indicator.width),
                            textLeft: textBox.left,
                            textRight: textBox.right,
                            iconLeft: iconBox?.left,
                            iconRight: iconBox?.right,
                            countLeft: countBox.left,
                            countRight: countBox.right
                        };
                    }));
                    expect(rows).toHaveLength(9);
                    for (const row of rows) {
                        if (rtl) {
                            expect(row.indicatorLeft - (row.iconRight ?? row.textRight), row.text).toBeGreaterThanOrEqual(4);
                            expect(row.textLeft - row.countRight, row.text).toBeGreaterThanOrEqual(0);
                            if (row.iconLeft !== undefined) {
                                expect(row.iconLeft - row.textRight, row.text).toBeGreaterThanOrEqual(4);
                            }
                        } else {
                            expect((row.iconLeft ?? row.textLeft) - row.indicatorRight, row.text).toBeGreaterThanOrEqual(4);
                            expect(row.countLeft - row.textRight, row.text).toBeGreaterThanOrEqual(0);
                            if (row.iconRight !== undefined) {
                                expect(row.textLeft - row.iconRight, row.text).toBeGreaterThanOrEqual(4);
                            }
                        }
                    }
                };
                await assertSpacing();
                for (const group of await page.getByRole('radiogroup').all()) {
                    const first = group.getByRole('radio').first();
                    await first.check();
                    await expect(first).toBeChecked();
                    await expect(group.getByRole('radio').nth(2)).toBeDisabled();
                }
                await assertSpacing();
            });
        }
    }
}
