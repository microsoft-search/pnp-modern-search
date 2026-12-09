import { createTheme, IButtonStyles, IIconProps, ISearchBoxStyles } from '@fluentui/react';
import { IReadonlyTheme } from '@microsoft/sp-component-base';

export function getSearchClearIconProps(_themeVariant: IReadonlyTheme | undefined, textColor?: string): IIconProps {
    const color = textColor || createTheme().semanticColors.inputText;

    return {
        iconName: 'Back',
        style: { color }
    };
}

export function getSearchClearWrapperStyles(): ISearchBoxStyles['clearButton'] {
    const palette = createTheme().palette;
    return {
        margin: 0,
        selectors: {
            '&:hover .ms-Button, .ms-Button:hover': { backgroundColor: palette.neutralLighter },
            '&:active .ms-Button, .ms-Button:active': { backgroundColor: palette.neutralLight }
        }
    };
}

/**
 * Builds the search button color styles, falling back to the theme primary button colors.
 * Colors are applied through Fluent UI styles (not CSS) so they take precedence over the
 * Fluent button defaults in every state without needing !important.
 * @param themeVariant the current theme variant
 * @param buttonColor custom button background color
 * @param textColor custom button text and icon color
 */
export function getSearchButtonColorStyles(themeVariant: IReadonlyTheme | undefined, buttonColor?: string, textColor?: string): IButtonStyles {

    const semanticColors = themeVariant?.semanticColors;
    const background = buttonColor || semanticColors?.primaryButtonBackground || '#0078d7';
    const backgroundHovered = buttonColor || semanticColors?.primaryButtonBackgroundHovered || '#0078d7';
    const text = textColor || semanticColors?.primaryButtonText || '#ffffff';
    const textHovered = textColor || semanticColors?.primaryButtonTextHovered || '#ffffff';

    return {
        root: { backgroundColor: background, color: text },
        rootHovered: { backgroundColor: backgroundHovered, color: textHovered },
        rootPressed: { backgroundColor: backgroundHovered, color: textHovered },
        icon: { color: text },
        iconHovered: { color: textHovered },
        iconPressed: { color: textHovered },
        label: { color: text },
        labelHovered: { color: textHovered }
    };
}
