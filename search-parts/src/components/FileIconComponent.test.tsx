jest.mock('@pnp/modern-search-extensibility', () => ({ BaseWebComponent: class {} }));
jest.mock('../helpers/FileTypeIconHelper', () => ({
    FileTypeIconHelper: { getBaseUrl: () => 'https://icons' }
}));
jest.mock('@fluentui/react', () => ({
    Icon: () => null,
    ImageFit: { contain: 0 },
    getTheme: () => ({})
}));
jest.mock('@fluentui/react-file-type-icons', () => ({
    getFileTypeIconAsUrl: (options: { extension?: string; type?: number }) =>
        `https://icons/${options.extension || ({ 1: 'docset', 2: 'folder', 4: 'listitem', 8: 'sponews', 13: 'splist', 0: 'generic' } as { [key: number]: string })[options.type]}.svg`,
    FileIconType: { genericFile: 0, docset: 1, folder: 2, listItem: 4, news: 8, list: 13 }
}));

import { FileIcon } from './FileIconComponent';

describe('FileIcon', () => {
    it.each(['1', '2'])('uses the SharePoint News icon for promoted state %s', promotedState => {
        expect(new FileIcon({ extension: 'aspx', promotedState, size: '32' }).render().props.imageProps.src)
            .toBe('https://icons/sponews.svg');
    });

    it('keeps the normal page icon for a normal page or missing state', () => {
        expect(new FileIcon({ extension: 'aspx', promotedState: 0 }).render().props.imageProps.src)
            .toBe('https://icons/aspx.svg');
        expect(new FileIcon({ extension: 'aspx' }).render().props.imageProps.src)
            .toBe('https://icons/aspx.svg');
    });

    it('keeps an explicit site logo or folder icon', () => {
        expect(new FileIcon({ extension: 'aspx', promotedState: 2, imageUrl: 'https://icons/site.svg' }).render().props.imageProps.src)
            .toBe('https://icons/site.svg');
        expect(new FileIcon({ extension: 'aspx', promotedState: 2, isContainer: 'true' }).render().props.imageProps.src)
            .toBe('https://icons/folder.svg');
    });

    it.each([
        ['STS_List_GenericList', 'aspx', 'splist'],
        ['sts_listitem_genericlist', '', 'listitem']
    ])('uses the Type filter icon for %s', (contentClass, extension, icon) => {
        expect(new FileIcon({ contentClass, extension }).render().props.imageProps.src)
            .toBe(`https://icons/${icon}.svg`);
    });

    it('preserves folder, news, explicit image and unrelated file icons', () => {
        expect(new FileIcon({ contentClass: 'STS_ListItem_GenericList', isContainer: 'true' }).render().props.imageProps.src)
            .toBe('https://icons/folder.svg');
        expect(new FileIcon({ contentClass: 'STS_ListItem_GenericList', promotedState: 2 }).render().props.imageProps.src)
            .toBe('https://icons/sponews.svg');
        expect(new FileIcon({ contentClass: 'STS_List_GenericList', imageUrl: 'https://icons/custom.svg' }).render().props.imageProps.src)
            .toBe('https://icons/custom.svg');
        expect(new FileIcon({ contentClass: 'STS_ListItem_DocumentLibrary', extension: 'docx' }).render().props.imageProps.src)
            .toBe('https://icons/docx.svg');
    });

    it.each([123, true, { value: 'STS_List_GenericList' }])('falls back for a non-string content class: %p', contentClass => {
        const invalidContentClass = contentClass as unknown as string;
        expect(new FileIcon({ contentClass: invalidContentClass, extension: 'docx' }).render().props.imageProps.src)
            .toBe('https://icons/docx.svg');
        expect(new FileIcon({ contentClass: invalidContentClass }).render().props.imageProps.src)
            .toBe('https://icons/generic.svg');
    });
});
