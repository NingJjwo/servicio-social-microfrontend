import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

export const AppTheme = definePreset(Aura, {
    semantic: {
        'primary-estudiante': {
            50: '{blue.50}',
            100: '{blue.100}',
            200: '{blue.200}',
            300: '{blue.300}',
            400: '{blue.400}',
            500: '{blue.500}',
            600: '{blue.600}',
            700: '{blue.700}',
            800: '{blue.800}',
            900: '{blue.900}',
            950: '{blue.950}',
        },
        'primary-coordinador': {
            50: '{purple.50}',
            100: '{purple.100}',
            200: '{purple.200}',
            300: '{purple.300}',
            400: '{purple.400}',
            500: '{purple.500}',
            600: '{purple.600}',
            700: '{purple.700}',
            800: '{purple.800}',
            900: '{purple.900}',
            950: '{purple.950}',
        },
        'primary-entidad': {
            50: '{teal.50}',
            100: '{teal.100}',
            200: '{teal.200}',
            300: '{teal.300}',
            400: '{teal.400}',
            500: '{teal.500}',
            600: '{teal.600}',
            700: '{teal.700}',
            800: '{teal.800}',
            900: '{teal.900}',
            950: '{teal.950}',
        },
        'coordinator': {
            'primary': '{purple.600}',
            'secondary': '{indigo.600}',
            'accent': '{purple.400}',
            'soft': '{purple.50}',
            'border': '{purple.100}',
            'glow-primary': '{purple.100}',
            'glow-secondary': '{indigo.100}',
            'bg': '{surface.50}',
            'selection': {
                'background': '{purple.100}',
                'text': '{purple.900}'
            },
            'gradient': 'linear-gradient(to right, {purple.600}, {indigo.600})'
        },
        colorScheme: {
            light: {
                'primary-estudiante': {
                    color: '{blue.500}',
                    inverseColor: '#ffffff',
                    hoverColor: '{blue.600}',
                    activeColor: '{blue.700}',
                },
                'primary-coordinador': {
                    color: '{purple.500}',
                    inverseColor: '#ffffff',
                    hoverColor: '{purple.600}',
                    activeColor: '{purple.700}',
                },
                'primary-entidad': {
                    color: '{teal.500}',
                    inverseColor: '#ffffff',
                    hoverColor: '{teal.600}',
                    activeColor: '{teal.700}',
                },
                surface: {
                    0: '#ffffff',
                    50: '{neutral.50}',
                    100: '{neutral.100}',
                    200: '{neutral.200}',
                    300: '{neutral.300}',
                    400: '{neutral.400}',
                    500: '{neutral.500}',
                    600: '{neutral.600}',
                    700: '{neutral.700}',
                    800: '{neutral.800}',
                    900: '{neutral.900}',
                    950: '{neutral.950}',
                },
            },
        },
    },
});
