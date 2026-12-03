// Content of the Economics page (header and project cards). Edit here; the page updates by itself.
// Portuguese texts are translations of the English texts supplied by the author — flagged for review.
import type { Lang } from '../i18n/ui';

type Bi = Record<Lang, string>;

export const economicsHeader = {
  name: 'Guilherme Ricardo',
  title: { en: 'PhD Candidate in Economics', pt: 'Doutorando em Economia' } as Bi,
  line: 'Economics | Research | Applied Econometrics',
};

export interface ProjectCard {
  id: string;
  title: Bi;
  subtitle?: Bi;
  description: Bi;
  category: 'educational';
  status: 'available' | 'todo';
  statusLabel?: Bi;
  tags?: string[];
  link?: { label: Bi; href: string };
}

export const economicsProjects: ProjectCard[] = [
  {
    id: 'introductory-economics',
    title: { en: 'Introductory Economics', pt: 'Economia Introdutória' },
    description: {
      en: 'An introductory economics learning resource that I intend to develop in the future. This project is not yet available.',
      pt: 'Um recurso de aprendizagem de economia introdutória que pretendo desenvolver no futuro. Este projeto ainda não está disponível.',
    },
    category: 'educational',
    status: 'todo',
    statusLabel: { en: 'To do · Coming soon', pt: 'Por fazer · Brevemente' },
  },
  {
    id: 'okuns-law-portugal',
    title: { en: 'Applied Econometrics with Python', pt: 'Econometria Aplicada com Python' },
    subtitle: { en: 'Okun’s Law in Portugal — A VAR and SVAR Analysis', pt: 'A Lei de Okun em Portugal — Uma análise VAR e SVAR' },
    description: {
      en: 'An applied econometrics project using Python to investigate Okun’s Law in Portugal. The analysis applies VAR and SVAR models to explore the dynamic relationship between GDP growth and unemployment.',
      pt: 'Um projeto de econometria aplicada que usa Python para investigar a Lei de Okun em Portugal. A análise aplica modelos VAR e SVAR para explorar a relação dinâmica entre o crescimento do PIB e o desemprego.',
    },
    category: 'educational',
    status: 'available',
    tags: ['Python', 'pandas', 'statsmodels', 'FRED', 'ADF', 'VAR', 'SVAR', 'Granger', 'IRF', 'Blanchard–Quah'],
    link: { label: { en: 'View on GitHub', pt: 'Ver no GitHub' }, href: 'https://github.com/guilhermericardo111/okuns_law_portugal' },
  },
];

export const researchSummary = {
  en: 'Research investigating the asymmetric effects of the ECB’s single monetary policy on income inequality across Eurozone countries, with a particular focus on the core-periphery divide. The research used Panel Vector Autoregression (PVAR) methodology to examine the relationship between monetary policy and inequality.',
  pt: 'Investigação sobre os efeitos assimétricos da política monetária única do BCE na desigualdade de rendimentos entre os países da Zona Euro, com especial atenção à divisão centro-periferia. A investigação usou a metodologia de Vetores Autorregressivos em Painel (PVAR) para examinar a relação entre política monetária e desigualdade.',
} as Bi;

export const researchMeta = {
  institution: 'ISCTE Business School',
  year: '2025',
  kind: { en: 'Master’s thesis', pt: 'Dissertação de mestrado' } as Bi,
  cta: { en: 'Read the research summary', pt: 'Ler o resumo da investigação' } as Bi,
  tags: ['PVAR', 'Monetary policy', 'Inequality', 'Euro Area', 'Core–Periphery'],
};

export const economicsLabels = {
  experience: { en: 'Experience', pt: 'Experiência' } as Bi,
  research: { en: 'Research', pt: 'Investigação' } as Bi,
  projects: { en: 'Projects', pt: 'Projetos' } as Bi,
};

/** Project categories (tabs). Add a category here and give projects a matching `category`. */
export const projectCategories = [
  { key: 'educational', label: { en: 'Educational', pt: 'Educativo' } as Bi },
] as const;
export const allLabel = { en: 'All', pt: 'Todos' } as Bi;
