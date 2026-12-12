import securityRules from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**', 'dev-dist/**', 'node_modules/**', 'src/**', 'server.ts'],
  },
  {
    files: ['**/*.rules'],
    ...securityRules.configs['flat/recommended'],
  },
];
