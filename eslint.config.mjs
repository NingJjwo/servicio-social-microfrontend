import nx from '@nx/eslint-plugin';

const LIBS = ['scope:lib-auth', 'scope:lib-ui', 'scope:lib-resilience'];

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/graphify-out/**',
      '**/.angular/**',
      '**/out-tsc/**',
    ],
  },
  {
    files: ['libs/**/*.ts', 'libs/**/*.tsx', 'libs/**/*.js', 'libs/**/*.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: false,
          allow: [],
          depConstraints: [
            {
              sourceTag: 'scope:app',
              onlyDependOnLibsWithTags: [
                'scope:app',
                'scope:feature',
                'scope:shared',
                'scope:env',
                ...LIBS,
              ],
            },
            {
              sourceTag: 'scope:feature-admin',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:feature-auth',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:feature-coordinador',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:feature-entidad',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:feature-estudiante',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:lib-auth',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:lib-ui',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:lib-resilience',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: [
                'scope:lib-auth',
                'scope:lib-ui',
                'scope:lib-resilience',
                'scope:env',
              ],
            },
            {
              sourceTag: 'scope:feature-landing',
              onlyDependOnLibsWithTags: [...LIBS, 'scope:shared', 'scope:env'],
            },
          ],
        },
      ],
    },
  },
];