// Hexagone Esports story page: achievements, photos and the closing message.
// Facts come from the author's own statements; photo captions only describe what is visible.
import type { Lang } from '../i18n/ui';
type Bi = Record<Lang, string>;

const IMG = '/images/projects/hexagone-esports';

export const facts: { value: string; label: Bi }[] = [
  { value: '2015–2020', label: { en: 'November 2015 to January 2020', pt: 'Novembro de 2015 a janeiro de 2020' } },
  { value: 'Founder & CEO', label: { en: 'My role', pt: 'O meu papel' } },
];

export const achievements: { game: string; result: Bi; detail?: Bi; extra?: Bi }[] = [
  { game: 'CS:GO', result: { en: 'National champions', pt: 'Campeões nacionais' }, detail: { en: 'Eurogamer 2018', pt: 'Eurogamer 2018' } },
  { game: 'Splatoon 2', result: { en: 'National champions', pt: 'Campeões nacionais' }, detail: { en: '2017 and 2018', pt: '2017 e 2018' } },
  { game: 'Crossfire', result: { en: 'National champions', pt: 'Campeões nacionais' }, detail: { en: '2019', pt: '2019' }, extra: { en: 'Also played in the international tier 1: Crossfire Elite League', pt: 'Participação no tier 1 internacional: Crossfire Elite League' } },
  { game: 'League of Legends', result: { en: 'Multiple participations in the national first tier', pt: 'Múltiplas participações no primeiro escalão nacional' }, detail: { en: 'Portuguese league (LPLOL)', pt: 'Liga portuguesa (LPLOL)' } },
];

export const featured = {
  src: `${IMG}/eurogamer-2018.webp`,
  alt: { en: 'Me holding the CS:GO champions’ trophy on stage, wearing a green Hexagone scarf; the plaque reads OMEN Eurogamer CS:GO Challenge, 1st place, Lisbon 05-2018', pt: 'Eu a segurar o troféu de campeões de CS:GO num palco, com um cachecol verde da Hexagone; a placa diz OMEN Eurogamer CS:GO Challenge, 1.º lugar, Lisboa 05-2018' } as Bi,
  caption: { en: 'Me with the CS:GO title at the OMEN Eurogamer Challenge, Lisbon, May 2018.', pt: 'Eu com o título de CS:GO no OMEN Eurogamer Challenge, Lisboa, maio de 2018.' } as Bi,
};

export const gamesLine: Bi = {
  en: 'Counter-Strike · League of Legends · FIFA · Splatoon 2 · Crossfire',
  pt: 'Counter-Strike · League of Legends · FIFA · Splatoon 2 · Crossfire',
};

export const hero = {
  src: `${IMG}/trophy-celebration.webp`,
  alt: { en: 'Hexagone players and staff in green scarves and jerseys gathered on a stage, one of them raising a trophy', pt: 'Jogadores e staff da Hexagone, com cachecóis e camisolas verdes, reunidos num palco, um deles a levantar um troféu' } as Bi,
};

export const gallery: { src: string; alt: Bi; caption: Bi }[] = [
  {
    src: `${IMG}/stage-together.webp`,
    alt: { en: 'Five players seen from behind, arms around each other, facing a large event hall', pt: 'Cinco jogadores vistos de costas, abraçados, virados para um grande pavilhão de evento' },
    caption: { en: 'Moche LPGO Final - Lisboa Games Week 2017', pt: 'Final Moche LPGO - Lisboa Games Week 2017' },
  },
  {
    src: `${IMG}/white-jersey.webp`,
    alt: { en: 'Two players in the white Hexagone Esports jersey, one seen from the back and one from the front', pt: 'Dois jogadores com a camisola branca da Hexagone Esports, um de costas e outro de frente' },
    caption: { en: 'Jersey 2019', pt: 'Jersey 2019' },
  },
  {
    src: `${IMG}/in-the-game.webp`,
    alt: { en: 'A player with headphones and a microphone, wearing a grey Hexagone hoodie, in the middle of a match', pt: 'Um jogador com auscultadores e microfone, de camisola cinzenta da Hexagone, a meio de um jogo' },
    caption: { en: 'Superliga CS:GO Final 2018', pt: 'Final Superliga CSGO 2018' },
  },
  {
    src: `${IMG}/team-group.webp`,
    alt: { en: 'Five members of the club posing together in Hexagone jerseys and jackets', pt: 'Cinco membros do clube a posar juntos com camisolas e casacos da Hexagone' },
    caption: { en: 'Two-time national champions in Splatoon 2 - Lisboa Games Week 2018', pt: 'Bicampeões nacionais Splatoon 2 - Lisboa Games Week 2018' },
  },
];

export const video = {
  id: '59GkJENhYbM',
  title: { en: 'Hexagone at Eurogamer - Episódio 2 - The moment', pt: 'Hexagone at Eurogamer - Episódio 2 - The moment' } as Bi,
  poster: hero.src,
  play: { en: 'Play video', pt: 'Ver vídeo' } as Bi,
  watchOnYoutube: { en: 'Watch on YouTube', pt: 'Ver no YouTube' } as Bi,
};

export const photoCredit: Bi = {
  en: 'Photo credits as shown on the images: Frag Líder, DEFS.pt.',
  pt: 'Créditos fotográficos conforme indicados nas imagens: Frag Líder, DEFS.pt.',
};

/** The club's closing announcement. Original text is Portuguese; the English version is a translation. */
export const farewell = {
  signature: 'Guilherme "Sparky" Ricardo',
  original: [
    'Hoje é um dia triste.',
    'Foram 4 anos de muitos sucessos, bons momentos e muita felicidade que hoje terá um fim.',
    'Não é uma decisão fácil e após diversas reuniões, temos a noção que fazer uma pausa será o melhor para todos os intervenientes.',
    'Todos deram o seu melhor, sempre com muito empenho e muita garra, para elevarem o nome do clube ao topo.',
    'Sentimos que neste momento não estamos a conseguir dar aos nossos jogadores, streamers, e toda a staff, o que estes necessitam e merecem, maioritariamente devido à falta de apoios.',
    'Portanto, iremos colocar o clube em standby por tempo indefinido até reencontrarmos as condições necessárias.',
  ],
  translation: [
    'Today is a sad day.',
    'Four years of great successes, good moments and a lot of happiness come to an end today.',
    'It is not an easy decision and, after several meetings, we understand that taking a break will be best for everyone involved.',
    'Everyone gave their best, always with great commitment and grit, to raise the club’s name to the top.',
    'We feel that right now we are not managing to give our players, streamers and all our staff what they need and deserve, mostly due to a lack of support.',
    'So we will put the club on standby for an indefinite time, until we find the necessary conditions again.',
  ],
};

export const labels = {
  story: { en: 'The story', pt: 'A história' } as Bi,
  achievements: { en: 'Achievements', pt: 'Conquistas' } as Bi,
  moments: { en: 'Moments', pt: 'Momentos' } as Bi,
  watch: { en: 'Watch', pt: 'Vídeo' } as Bi,
  ending: { en: 'How it ended', pt: 'Como terminou' } as Bi,
  endingNote: {
    en: 'The club’s closing announcement. Original in Portuguese; English translation below the original.',
    pt: 'O comunicado de encerramento de atividade do clube.',
  } as Bi,
  original: { en: 'Original (Portuguese)', pt: '' } as Bi,
  translation: { en: 'English translation', pt: '' } as Bi,
  more: { en: 'More about Hexagone', pt: 'Mais sobre a Hexagone' } as Bi,
  games: { en: 'Games', pt: 'Jogos' } as Bi,
};
