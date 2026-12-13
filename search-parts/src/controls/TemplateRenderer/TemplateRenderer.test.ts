jest.mock('./TemplateRenderer.scss', () => ({}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    LayoutRenderType: { Handlebars: 'Handlebars', AdaptiveCards: 'AdaptiveCards' }
}));

import { TemplateRenderer } from './TemplateRenderer';
import ITemplateRendererProps from './ITemplateRendererProps';

const buildProps = (sort: { selectedSortFieldName: string; selectedSortDirection: number }): ITemplateRendererProps => ({
    templateContent: '<div></div>',
    templateContext: {
        data: { items: [{ Title: 'A' }] },
        inputQueryText: 'x',
        paging: { currentPageNumber: 1 },
        filters: {},
        properties: {},
        theme: {},
        selectedKeys: [],
        sort
    }
} as unknown as ITemplateRendererProps);

describe('TemplateRenderer', () => {
    // Exercise the private comparison directly: rendering requires the template service
    const shouldUpdateTemplate = (prev: ITemplateRendererProps, next: ITemplateRendererProps): boolean =>
        (TemplateRenderer.prototype as unknown as { shouldUpdateTemplate(p: ITemplateRendererProps, n: ITemplateRendererProps): boolean })
            .shouldUpdateTemplate(prev, next);

    it('re-renders when only the sort changes, so the sort control reflects it', () => {
        const prev = buildProps({ selectedSortFieldName: 'Title', selectedSortDirection: 1 });
        expect(shouldUpdateTemplate(prev, buildProps({ selectedSortFieldName: 'Title', selectedSortDirection: 2 }))).toBe(true);
        expect(shouldUpdateTemplate(prev, buildProps({ selectedSortFieldName: 'LastModifiedTime', selectedSortDirection: 1 }))).toBe(true);
    });

    it('does not re-render when nothing changed', () => {
        const sort = { selectedSortFieldName: 'Title', selectedSortDirection: 1 };
        expect(shouldUpdateTemplate(buildProps(sort), buildProps({ ...sort }))).toBe(false);
    });
});
