import canon from '@tanaab/canon/lint/prettier';

export default {
  ...canon,
  overrides: [
    ...(canon.overrides ?? []),
    {
      files: ['.github/ISSUE_TEMPLATE/*.yml', '.agent-system/**/*.{yaml,yml}'],
      options: {
        singleQuote: false,
      },
    },
  ],
};
