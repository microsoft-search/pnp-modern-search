/**
 * Covers the rejection feedback path of the filter search box: when the Web Part rejects an
 * update (e.g. an unsupported filter combination), the picker must drop the pending tag and
 * mirror the still accepted selection instead of showing a phantom chip.
 */
jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseWebComponent: class { },
    ExtensibilityConstants: {}
}));
jest.mock('./FilterSearchBoxComponent.module.scss', () => ({}));
jest.mock('../../helpers/TaxonomyHelper', () => ({
    TaxonomyHelper: { extractPreferredPeopleDisplayLabel: () => '', normalizeReadableLabelCandidate: () => '' }
}));
jest.mock('CommonStrings', () => ({ General: { TagPickerStrings: { SearchPlaceholder: '', NoResultsSearchMessage: '' } } }), { virtual: true });
jest.mock('@fluentui/react', () => ({
    IconButton: () => null,
    TagPicker: () => null,
    Text: () => null,
    Spinner: () => null,
    SpinnerSize: { xSmall: 0 }
}));

import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import { FilterSearchBox } from './FilterSearchBoxComponent';

const filterValues = [
    { name: 'Word', value: 'word', selected: true, selectedOnce: true },
    { name: 'Folder', value: 'folder', selected: false, selectedOnce: false }
];

function mountBox(): { box: any; cleanup: () => void } {
    const container = document.createElement('div');
    document.body.appendChild(container);
    let box: any;
    act(() => {
        ReactDOM.render(
            React.createElement(FilterSearchBox, {
                ref: (instance: any) => { box = instance; },
                filter: { filterName: 'Type', values: filterValues } as any,
                instanceId: 'wp-1',
                onFilterValueUpdated: jest.fn()
            }),
            container
        );
    });
    return { box, cleanup: () => ReactDOM.unmountComponentAtNode(container) };
}

describe('FilterSearchBox rejection restore', () => {
    it('restores the accepted selection and stops the progress feedback when the update is rejected', () => {
        const { box, cleanup } = mountBox();
        try {
            act(() => {
                box.state.selectedValues = [
                    { key: 'word', name: 'Word' },
                    { key: 'pdf', name: 'PDF' }
                ];
                box.setState({ isSelectionInProgress: true });
            });

            act(() => box.restoreSelectionFromAccepted(['word']));

            expect(box.state.selectedValues).toEqual([{ key: 'word', name: 'Word' }]);
            expect(box.state.isSelectionInProgress).toBe(false);
            expect(box.state.selectedSignature).toBe('word');
        } finally {
            cleanup();
        }
    });

    it('clears the selection feedback timer so no stale spinner keeps running', () => {
        const { box, cleanup } = mountBox();
        try {
            act(() => {
                box.selectionFeedbackTimer = setTimeout(() => undefined, 1000);
                box.setState({ isSelectionInProgress: true });
            });

            act(() => box.restoreSelectionFromAccepted(['word', 'folder']));

            expect(box.selectionFeedbackTimer).toBeNull();
            expect(box.state.isSelectionInProgress).toBe(false);
            expect(box.state.selectedValues.map(tag => tag.key).sort()).toEqual(['folder', 'word']);
        } finally {
            cleanup();
        }
    });

    it('restores from available values updated in the same batch', () => {
        const { box, cleanup } = mountBox();
        try {
            act(() => {
                box.setState({ availableValues: [{ key: 'folder', name: 'Updated folder' }] });
                box.restoreSelectionFromAccepted(['folder']);
            });

            expect(box.state.selectedValues).toEqual([{ key: 'folder', name: 'Updated folder' }]);
        } finally {
            cleanup();
        }
    });
});
