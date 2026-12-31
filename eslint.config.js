import canon from '@tanaab/canon/lint/eslint';

export default [
  ...canon,
  {
    ignores: [
      '.agent-system/{backups,repositories,worktrees}/',
      '**/.scratch/**',
      '**/.tmp/**',
      '**/temp/**',
      '**/cache/**',
    ],
  },
];
