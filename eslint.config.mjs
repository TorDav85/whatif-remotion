// Flat config ESLint (ESLint ≥ 9). Le dépôt n'avait aucune configuration : l'objectif est de
// détecter de vrais défauts sans réécrire l'existant (aucune vérification pixel n'est possible
// dans le sandbox de l'équipe, donc le rendu est figé).
//
// Portée volontairement limitée aux sources TypeScript : `src/**`, `tests/**` et la config
// Remotion. Les scripts/*.mjs (Node, ESM, non typés) ne sont pas lintés ici — ils demanderaient
// des globals Node et feraient doublon avec les travaux d'un autre chantier.
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const TS_FILES = ['**/*.ts', '**/*.tsx'];

export default tseslint.config(
  {
    ignores: ['node_modules/**', '.cache/**', '.venv/**', 'out/**', 'review/**', 'public/**', 'coverage/**', 'dist/**'],
  },
  ...tseslint.configs.recommended,
  {
    files: TS_FILES,
    // Le plugin est enregistré pour tout le TypeScript : des commentaires
    // `eslint-disable-line react-hooks/*` existaient déjà dans src/ et ESLint ≥ 9 refuse
    // une directive visant une règle inconnue (erreur « Definition for rule … was not
    // found »). Enregistrer le plugin les rend valides même dans les dossiers ci-dessous où
    // une seule règle est armée.
    plugins: {'react-hooks': reactHooks},
    rules: {
      // La règle de base ne comprend pas les types : celle de typescript-eslint la remplace.
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
      // Complément de rules-of-hooks : dépendances d'effet manquantes ou en trop.
      'react-hooks/exhaustive-deps': 'warn',
      // Dette préexistante mesurée le 2026-11-10 : 24 `any` et 7 expressions mortes dans
      // src/**, 1 `let` jamais réassigné. Ces fichiers sont hors de mon périmètre (3 agents
      // les éditent en parallèle) : les rétrograder en warn garde la CI verte sans masquer
      // la dette. À repasser en `error` une fois src/ nettoyé.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      'prefer-const': 'warn',
    },
  },
  {
    // Code partagé, cœur et éditeur : la règle est bloquante.
    files: ['src/shared/**/*.{ts,tsx}', 'src/core/**/*.{ts,tsx}', 'src/editor/**/*.{ts,tsx}'],
    rules: {'react-hooks/rules-of-hooks': 'error'},
  },
  {
    // Scènes des épisodes : les corriger changerait le rendu (aucune vérification pixel
    // possible ici) — `warn`, visible mais non bloquant.
    files: ['src/videos/**/*.{ts,tsx}'],
    rules: {'react-hooks/rules-of-hooks': 'warn'},
  },
);
