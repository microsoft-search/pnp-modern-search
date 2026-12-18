const React = require('react');
const ReactDOM = require('react-dom');
const { createTheme, loadTheme, setRTL } = require('@fluentui/react');
const { FilterCheckBoxList } = require('../../lib-commonjs/components/filters/FilterCheckBoxListComponent');

window.__pnpModernSearchFileTypeIconBaseUrl = 'https://icons.invalid/assets/item-types/';
window.renderFilters = ({ rtl, dark }) => {
    setRTL(rtl);
    const theme = dark
        ? createTheme({
            isInverted: true,
            palette: { white: '#201f1e', neutralPrimary: '#f3f2f1', neutralLighter: '#323130' }
        })
        : createTheme({});
    loadTheme(theme);
    document.body.style.backgroundColor = theme.semanticColors.bodyBackground;

    ReactDOM.render(React.createElement(React.Fragment, null,
        ...['Location', 'Owner', 'Type'].map(filterName => React.createElement('section', { key: filterName },
            React.createElement('h2', null, filterName),
            React.createElement(FilterCheckBoxList, {
                filterName,
                displayName: filterName,
                isTypeFilter: filterName === 'Type',
                themeVariant: theme,
                showCount: true,
                values: ['First value', 'Selected value', 'Disabled value'].map((name, index) => ({
                    name,
                    value: `${index}`,
                    icon: filterName === 'Type' ? 'docx' : undefined,
                    count: 10 + index,
                    selected: index === 1,
                    disabled: index === 2
                })),
                onChecked: () => {}
            })
        ))
    ), document.getElementById('root'));
};
