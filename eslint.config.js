import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ['**/*.{ts,js}'],
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'node:test',
                            message: 'Use vitest instead',
                        },
                    ],
                },
            ],
        },
    },
);
