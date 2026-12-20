import base from '@stockbox/config/eslint';

export default [
  ...base,
  {
    files: ['server/**/*.js'],
    languageOptions: {
      globals: { SpreadsheetApp: 'readonly', HtmlService: 'readonly' },
    },
    rules: { '@typescript-eslint/no-unused-vars': 'off' },
  },
];
