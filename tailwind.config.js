import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';
import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Poppins', ...defaultTheme.fontFamily.sans],
                poppins: ['Poppins', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                'curious-blue': {
                    DEFAULT: '#2A8AC9',
                    300: '#66AFDF',
                    500: '#2A8AC9',
                    700: '#174A6C',
                },
                pelorous: {
                    DEFAULT: '#39A1C8',
                    300: '#7FCCE9',
                    500: '#39A1C8',
                    700: '#1F5B71',
                },
            },
        },
    },

    daisyui: {
        themes: [
            {
                tka: {
                    primary: '#2887C6',
                    secondary: '#f000b8',
                    accent: '#1dcdbc',
                    neutral: '#2b3440',
                    'base-100': '#ffffff',
                    info: '#3abff8',
                    success: '#36d399',
                    warning: '#fbbd23',
                    error: '#f87272',
                },
            },
        ],
        logs: false,
    },

    plugins: [daisyui, forms({ strategy: 'class' })],
};
