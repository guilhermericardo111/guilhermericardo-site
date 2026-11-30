// All interface text lives here, one entry per language.
// Content (projects, articles...) is separate and lives in src/content/.
export const languages = ['pt', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'en';

export const langNames: Record<Lang, { native: string; inPt: string; inEn: string }> = {
  pt: { native: 'Português', inPt: 'português', inEn: 'Portuguese' },
  en: { native: 'English', inPt: 'inglês', inEn: 'English' },
};

export const ui = {
  pt: {
    siteTitle: 'Guilherme Ricardo — Economia e Esports',
    siteDescription: 'Website pessoal e portefólio de Guilherme Ricardo: Economia e Esports.',
    economics: 'Economia',
    esports: 'Esports',
    projects: 'Projetos',
    research: 'Investigação',
    articles: 'Artigos',
    career: 'Carreira',
    home: 'Início',
    enter: 'Entrar',
    language: 'Idioma',
    backToStart: 'Voltar ao início',
    underConstruction: 'Em construção',
    underConstructionText: 'Esta secção está a ser preparada.',
    skipToContent: 'Saltar para o conteúdo',
    mainNav: 'Navegação principal',
    // content system
    placeholderBadge: 'Conteúdo provisório',
    placeholderNotice: 'Conteúdo provisório: este texto serve apenas de exemplo e será substituído por conteúdo real.',
    onlyAvailableIn: (l: string) => `Este conteúdo está disponível apenas em ${l}.`,
    onlyIn: (l: string) => `Só em ${l}`,
    viewAll: 'Ver tudo',
    viewAllProjects: 'Ver todos os projetos',
    viewAllResearch: 'Ver toda a investigação',
    readMore: 'Ver detalhes',
    selectedProjects: 'Projetos em destaque',
    featuredResearch: 'Investigação em destaque',
    profile: 'Perfil profissional',
    profileLink: 'Ver carreira completa',
    noItems: 'Ainda não há conteúdo nesta secção.',
    overview: 'Visão geral',
    toolsAndTech: 'Tecnologias e ferramentas',
    images: 'Imagens e visualizações',
    documents: 'Documentos e ficheiros',
    links: 'Ligações externas',
    researchQuestion: 'Questão de investigação',
    references: 'Referências',
    relatedDocuments: 'Documentos relacionados',
    published: 'Data',
    status: 'Estado',
    type: 'Tipo',
    backTo: (s: string) => `← ${s}`,
    researchTypes: {
      dissertation: 'Dissertação',
      paper: 'Artigo académico',
      'working-paper': 'Documento de trabalho',
      ongoing: 'Investigação em curso',
      proposal: 'Proposta de investigação',
    },
    researchStatus: { completed: 'Concluído', ongoing: 'Em curso', proposal: 'Proposta' },
    // economics home & career
    economicsIntroPlaceholder: 'Breve apresentação do trabalho em Economia. Texto a definir.',
    economicsProfilePlaceholder: 'Resumo do perfil profissional em Economia. Texto a definir.',
    academicBackground: 'Formação académica',
    professionalExperience: 'Experiência profissional',
    experience: 'Experiência profissional',
    skills: 'Competências técnicas',
    qualifications: 'Qualificações relevantes',
    timelineUnderConstruction: 'A cronologia está em construção. Entretanto, o percurso completo está no LinkedIn.',
    toBeAdded: 'A adicionar.',
    linkedin: 'Ver no LinkedIn',
    needsReviewNotice: 'Informação compilada a partir de fontes públicas, ainda por confirmar pelo autor.',
    projectStatus: { active: 'Ativo', closed: 'Encerrado', 'in-development': 'Em desenvolvimento' },
    esportsRoleNow: 'Professor Assistente Convidado em Esports',
    esportsRoleFounder: 'Fundador e antigo CEO da Hexagone Esports',
    experienceTitle: 'Experiência',
    fullCareer: 'Carreira completa',
    // esports
    esportsIntroPlaceholder: 'Breve apresentação do trabalho em Esports. Texto a definir.',
    esportsExperiencePlaceholder: 'Destaques da experiência profissional em Esports. Texto a definir.',
    experienceHighlights: 'Experiência em destaque',
    featuredArticles: 'Artigos em destaque',
    viewAllArticles: 'Ver todos os artigos',
    all: 'Todos',
    categoryLabel: 'Categoria',
    categories: { opinion: 'Opinião', papers: 'Papers', research: 'Investigação' },
    categoryNav: 'Categorias de artigos',
    relatedArticles: 'Artigos relacionados',
    esportsExperience: 'Experiência profissional em Esports',
    organisationsProjects: 'Organizações e projetos',
    rolesResponsibilities: 'Funções e responsabilidades',
    achievements: 'Conquistas e atividades',
    footerNote: 'Guilherme Ricardo',
  },
  en: {
    siteTitle: 'Guilherme Ricardo — Economics and Esports',
    siteDescription: 'Personal website and portfolio of Guilherme Ricardo: Economics and Esports.',
    economics: 'Economics',
    esports: 'Esports',
    projects: 'Projects',
    research: 'Research',
    articles: 'Articles',
    career: 'Career',
    home: 'Home',
    enter: 'Enter',
    language: 'Language',
    backToStart: 'Back to start',
    underConstruction: 'Under construction',
    underConstructionText: 'This section is being prepared.',
    skipToContent: 'Skip to content',
    mainNav: 'Main navigation',
    placeholderBadge: 'Placeholder content',
    placeholderNotice: 'Placeholder content: this text is only an example and will be replaced with real content.',
    onlyAvailableIn: (l: string) => `This content is only available in ${l}.`,
    onlyIn: (l: string) => `${l} only`,
    viewAll: 'View all',
    viewAllProjects: 'View all projects',
    viewAllResearch: 'View all research',
    readMore: 'View details',
    selectedProjects: 'Selected projects',
    featuredResearch: 'Featured research',
    profile: 'Professional profile',
    profileLink: 'See full career',
    noItems: 'There is no content in this section yet.',
    overview: 'Overview',
    toolsAndTech: 'Technologies and tools',
    images: 'Images and visualisations',
    documents: 'Documents and downloads',
    links: 'External links',
    researchQuestion: 'Research question',
    references: 'References',
    relatedDocuments: 'Related documents',
    published: 'Date',
    status: 'Status',
    type: 'Type',
    backTo: (s: string) => `← ${s}`,
    researchTypes: {
      dissertation: 'Dissertation',
      paper: 'Academic paper',
      'working-paper': 'Working paper',
      ongoing: 'Ongoing research',
      proposal: 'Research proposal',
    },
    researchStatus: { completed: 'Completed', ongoing: 'Ongoing', proposal: 'Proposal' },
    economicsIntroPlaceholder: 'A short introduction to the work in Economics. Text to be defined.',
    economicsProfilePlaceholder: 'A brief summary of the professional profile in Economics. Text to be defined.',
    academicBackground: 'Academic Background',
    professionalExperience: 'Professional Experience',
    experience: 'Professional experience',
    skills: 'Technical skills',
    qualifications: 'Relevant qualifications',
    timelineUnderConstruction: 'The timeline is under construction. In the meantime, the full background is on LinkedIn.',
    toBeAdded: 'To be added.',
    linkedin: 'View on LinkedIn',
    needsReviewNotice: 'Information compiled from public sources, not yet confirmed by the author.',
    projectStatus: { active: 'Active', closed: 'Closed', 'in-development': 'In development' },
    esportsRoleNow: 'Invited Assistant Professor in Esports',
    esportsRoleFounder: 'Founder & Former CEO of Hexagone Esports',
    experienceTitle: 'Experience',
    fullCareer: 'Full career',
    // esports
    esportsIntroPlaceholder: 'A short introduction to the work in Esports. Text to be defined.',
    esportsExperiencePlaceholder: 'Highlights of professional experience in Esports. Text to be defined.',
    experienceHighlights: 'Experience highlights',
    featuredArticles: 'Featured articles',
    viewAllArticles: 'View all articles',
    all: 'All',
    categoryLabel: 'Category',
    categories: { opinion: 'Opinion', papers: 'Papers', research: 'Research' },
    categoryNav: 'Article categories',
    relatedArticles: 'Related articles',
    esportsExperience: 'Professional experience in Esports',
    organisationsProjects: 'Organisations and projects',
    rolesResponsibilities: 'Roles and responsibilities',
    achievements: 'Achievements and activities',
    footerNote: 'Guilherme Ricardo',
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

/** Build a URL inside the site: url('pt', 'economics', 'projects') -> /pt/economics/projects/ */
export function url(lang: Lang, ...parts: string[]) {
  const path = [lang, ...parts].filter(Boolean).join('/');
  return `/${path}/`;
}

/** Same page in another language: swaps the first path segment. */
export function switchLangPath(pathname: string, to: Lang) {
  const segments = pathname.split('/').filter(Boolean);
  segments[0] = to;
  return `/${segments.join('/')}/`;
}

export const LINKEDIN_URL = 'https://www.linkedin.com/in/guilherme-ricardo-464877140/';

export function formatDate(date: Date, lang: Lang) {
  return new Intl.DateTimeFormat(lang === 'pt' ? 'pt-PT' : 'en-GB', { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(date);
}
