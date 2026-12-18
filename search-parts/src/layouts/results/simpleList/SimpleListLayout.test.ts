jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseLayout: class { public properties = {}; }
}));
jest.mock('@microsoft/sp-property-pane', () => ({
    PropertyPaneFieldType: { Custom: 'Custom' },
    PropertyPaneButton: (targetProperty: string, properties: unknown) => ({ targetProperty, properties }),
    PropertyPaneButtonType: { Normal: 'Normal' },
    PropertyPaneToggle: (targetProperty: string, properties: unknown) => ({ targetProperty, properties }),
    PropertyPaneTextField: (targetProperty: string, properties: unknown) => ({ targetProperty, properties })
}));
jest.mock('CommonStrings', () => ({
    Layouts: {
        SimpleList: {},
        DetailsList: {
            ExportColumnsJsonSyntaxError: 'Invalid JSON syntax',
            ExportColumnsJsonValidationError: 'Invalid mapping',
            ExportColumnsMissingPropertiesError: 'Missing selected properties: {0}',
            ValidateJsonButtonLabel: 'Validate JSON',
            ExportColumnsJsonValid: 'All selected'
        }
    }
}), { virtual: true });

import { AdaptiveCardsSimpleListLayout, SimpleListLayout } from './SimpleListLayout';
import { Template } from 'adaptivecards-templating';
import * as Handlebars from 'handlebars';

const readFileSync: (path: string, encoding: string) => string = require('fs').readFileSync;
const resolve: (...paths: string[]) => string = require('path').resolve;
const currentDirectory: () => string = require('process').cwd;

function findIconText(value: unknown): string | undefined {
    if (!value || typeof value !== 'object') {
        return undefined;
    }

    for (const [key, nested] of Object.entries(value)) {
        if (key === 'text' && typeof nested === 'string' && nested.includes('<pnp-iconfile')) {
            return nested;
        }
        const found = findIconText(nested);
        if (found) {
            return found;
        }
    }
    return undefined;
}

describe('Type result icon templates', () => {
    it.each([
        'detailsList/details-list.html',
        'cards/cards.html',
        'simpleList/simple-list.html',
        'people/people.html',
        'debug/results-debug.html'
    ])('keeps the pager visible on an empty later page in %s', file => {
        const source = readFileSync(resolve(currentDirectory(), 'src/layouts/results', file), 'utf8');
        const condition = source.match(/\{\{#if \(or \(gt @root\.paging\.currentPageNumber 1\).*?\}\}/)?.[0];
        expect(condition).toBeDefined();
        const handlebars = Handlebars.create();
        handlebars.registerHelper('or', (left, right) => left || right);
        handlebars.registerHelper('gt', (left, right) => left > right);
        const render = handlebars.compile(`${condition}visible{{/if}}`);
        const context = (page: number, total: number) => ({
            paging: { currentPageNumber: page },
            data: { totalItemsCount: total },
            properties: { paging: { hidePageNumbers: false, itemsCountPerPage: 10 } }
        });
        expect(render(context(2, 10))).toBe('visible');
        expect(render(context(1, 10))).toBe('');
    });

    it('passes the configured content-class field to the details list', () => {
        const source = readFileSync(resolve(currentDirectory(), 'src/layouts/results/detailsList/details-list.html'), 'utf8');
        const detailsList = source.match(/<pnp-detailslist\s[\s\S]*?>/)?.[0];
        const button = source.match(/<pnp-details-selected-item-button\s[\s\S]*?>/)?.[0];
        expect(detailsList).toBeDefined();
        expect(button).not.toContain('data-content-class-field');
        const attribute = detailsList.match(/data-content-class-field="[^"]*"/)?.[0];
        expect(attribute).toBeDefined();
        expect(Handlebars.compile(attribute)({ slots: { contentclass: 'CustomClass' } }))
            .toBe('data-content-class-field="CustomClass"');
    });

    it('passes each current slider item to its document card', () => {
        const source = readFileSync(resolve(currentDirectory(), 'src/layouts/results/slider/slider.html'), 'utf8');
        const card = source.match(/<pnp-documentcard\s[\s\S]*?>/)?.[0];
        expect(card).toBeDefined();
        const attribute = card.match(/data-item="[^"]*"/)?.[0];
        expect(attribute).toBeDefined();
        const handlebars = Handlebars.create();
        handlebars.registerHelper('JSONstringify', value => JSON.stringify(value));
        const outer = handlebars.compile(attribute)({});
        const inner = handlebars.compile(`{{#with item as |item|}}<pnp-documentcard ${outer}></pnp-documentcard>{{/with}}`);
        for (const item of [{ Title: 'News', PromotedState: 2 }, { Title: 'Page', PromotedState: 0 }]) {
            const host = document.createElement('div');
            host.innerHTML = inner({ item });
            expect(JSON.parse(host.firstElementChild.getAttribute('data-item'))).toEqual(item);
        }
    });

    it.each([
        ['simple list', require('./simple-list.json')],
        ['custom', require('../custom/results-custom.json')]
    ])('passes the configured content class in %s', (_name, card) => {
        const iconText = findIconText(card);
        expect(iconText).toBeDefined();
        const template = new Template({ rows: [{ $data: '${$root.data.items}', text: iconText }] });
        const expand = (slots: Record<string, string>, item: Record<string, string>) =>
            template.expand({ $root: { slots, data: { items: [item] } } }).rows[0].text;

        expect(expand({ FileType: 'FileType', contentclass: 'ClassField' }, {
            FileType: 'aspx', ClassField: 'STS_List_GenericList'
        })).toContain("data-content-class='STS_List_GenericList'");
        expect(expand({ FileType: 'FileType' }, { FileType: 'docx' }))
            .toContain("data-content-class=''");
    });
});

describe('Simple List export settings', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('exposes export settings for the Handlebars layout', async () => {
        const layout = new SimpleListLayout({});
        await layout.onInit();
        layout.properties.enableCsvExport = true;
        const fields = layout.getPropertyPaneFieldsConfiguration(['Title']).map(field => field.targetProperty);
        expect(fields).toContain('layoutProperties.enableCsvExport');
        expect(fields).toContain('layoutProperties.exportColumns');
        expect(fields).toContain('layoutProperties.validateExportColumns');
        expect(fields).toContain('layoutProperties.exportColumnsEditor');
    });

    it('shows validation results for the configured selected properties', async () => {
        const layout = new SimpleListLayout({});
        await layout.onInit();
        layout.properties.enableCsvExport = true;
        layout.properties.exportColumns = '{"Title":"Title","Author":"Author"}';
        const fields = layout.getPropertyPaneFieldsConfiguration(['Title']);
        const validateButton = fields.find(field => field.targetProperty === 'layoutProperties.validateExportColumns');
        const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => undefined);

        expect(validateButton.properties.buttonType).toBe('Normal');
        validateButton.properties.onClick();

        expect(alertSpy).toHaveBeenCalledWith('Missing selected properties: Author');
        alertSpy.mockRestore();
    });

    it('hides the JSON field and validation button when CSV export is disabled', async () => {
        const layout = new SimpleListLayout({});
        await layout.onInit();
        const fields = layout.getPropertyPaneFieldsConfiguration(['Title']).map(field => field.targetProperty);

        expect(fields).not.toContain('layoutProperties.exportColumns');
        expect(fields).not.toContain('layoutProperties.validateExportColumns');
        expect(fields).not.toContain('layoutProperties.exportColumnsEditor');
    });

    it.each([
        ['{"Title":"Title","Path":"Path",}', 'Invalid JSON syntax'],
        ['', 'Invalid JSON syntax'],
        ['{"Title":""}', 'Invalid mapping'],
        ['{"Title":"Title","Author":"Author"}', 'Missing selected properties: Author']
    ])('validates the rejected draft after a property-pane refresh: %s', async (draft, expectedError) => {
        const layout = new SimpleListLayout({});
        await layout.onInit();
        layout.properties.enableCsvExport = true;
        layout.properties.exportColumns = '{"Title":"Title"}';
        const fields = layout.getPropertyPaneFieldsConfiguration(['Title']);
        const textbox = fields.find(field => field.targetProperty === 'layoutProperties.exportColumns');
        const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => undefined);

        expect(textbox.properties.onGetErrorMessage(draft)).toBe(expectedError);
        expect(layout.properties.exportColumns).toBe('{"Title":"Title"}');
        fields.find(field => field.targetProperty === 'layoutProperties.validateExportColumns').properties.onClick();
        expect(alertSpy).toHaveBeenLastCalledWith(expectedError);

        const refreshedFields = layout.getPropertyPaneFieldsConfiguration(['Title']);
        const refreshedTextbox = refreshedFields.find(field => field.targetProperty === 'layoutProperties.exportColumns');
        expect(refreshedTextbox.properties.value).toBe(draft);
        refreshedFields.find(field => field.targetProperty === 'layoutProperties.validateExportColumns').properties.onClick();
        expect(alertSpy).toHaveBeenLastCalledWith(expectedError);

        expect(refreshedTextbox.properties.onGetErrorMessage('{"Title":"Corrected"}')).toBe('');
        refreshedFields.find(field => field.targetProperty === 'layoutProperties.validateExportColumns').properties.onClick();
        expect(alertSpy).toHaveBeenLastCalledWith('All selected');
    });

    it('hides unsupported export settings in Adaptive Cards mode, even if previously enabled', async () => {
        const layout = new AdaptiveCardsSimpleListLayout({});
        await layout.onInit();
        layout.properties.enableCsvExport = true;
        const fields = layout.getPropertyPaneFieldsConfiguration(['Title']).map(field => field.targetProperty);
        expect(fields).not.toContain('layoutProperties.enableCsvExport');
        expect(fields).not.toContain('layoutProperties.exportColumns');
        expect(fields).not.toContain('layoutProperties.validateExportColumns');
        expect(fields).not.toContain('layoutProperties.exportColumnsEditor');
    });
});