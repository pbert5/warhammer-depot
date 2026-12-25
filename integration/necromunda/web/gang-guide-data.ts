import nomads from './guide-ash-waste-nomads';
import chaos from './guide-chaos-helot';
import grinders from './guide-corpse-grinder-cults';
import ogryns from './guide-free-ogryns';
import cults from './guide-genestealer-cults';
import cawdor from './guide-house-cawdor';
import delaque from './guide-house-delaque';
import escher from './guide-house-escher';
import orlock from './guide-house-orlock';
import vanSaar from './guide-house-van-saar';
import squats from './guide-ironhead-squats';
import outcasts from './guide-outcasts';
import enforcers from './guide-palanite-enforcers';
import spyrers from './guide-spyre-hunters';
import malstrain from './guide-the-malstrain';
import venators from './guide-venators';

export interface GuideFighter {
  name: string;
  role: string;
  cost: number;
  xp: number;
  stats: (number | null)[];
  save?: number;
  primary: string[];
  secondary: string[];
  skills: string[];
  equipment: string[];
  rules: string[];
  freeSkill: boolean;
  guidance: string;
  url: string;
}

export const topics = ['Gang rules', 'Armoury', 'Skills & tactics', 'Campaign', 'Lore'] as const;
export interface GangGuide {
  slug: string;
  house: string;
  book: string;
  overview: string;
  sources: { title: string; url: string }[];
  // The first list is the default. Membership is explicit even without a numerical cap.
  lists: {
    name: string;
    description: string;
    url: string;
    limits: Partial<Record<string, string>>;
  }[];
  fighters: GuideFighter[];
  topics: { section: (typeof topics)[number]; title: string; text: string; url?: string }[];
}

export const guides: GangGuide[] = [
  cawdor,
  delaque,
  escher,
  orlock,
  vanSaar,
  enforcers,
  venators,
  grinders,
  nomads,
  chaos,
  ogryns,
  cults,
  squats,
  outcasts,
  spyrers,
  malstrain
];
export function guideFor(house: string) {
  return guides.find((g) => g.house === house);
}

export function findGuide(slug: string | null) {
  return guides.find((g) => g.slug === slug || g.slug.replace(/^house-/, '') === slug);
}

export function guideList(guide: GangGuide, variant = '') {
  return (
    guide.lists.find((l) => l.name.toLowerCase() === variant.trim().toLowerCase()) ?? guide.lists[0]
  );
}

export function guidePresets(guide: GangGuide, variant?: string) {
  const { limits } = guideList(guide, variant);
  return guide.fighters.filter((f) => Object.hasOwn(limits, f.name));
}
