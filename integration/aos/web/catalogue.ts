import catalogue from './catalogue.json';

export interface Profile {
  name: string;
  points: number;
  size: number;
  hero: boolean;
  unique: boolean;
  legends: boolean;
  reinforceable: boolean;
  keywords: string;
  base: string;
}

export interface Faction {
  name: string;
  alliance: string;
  units: Profile[];
}

export const factions: Faction[] = catalogue.factions;
export const { source, date, edition } = catalogue;
