import { labelTranslator } from './theme-labels';
import AC from './puppy-factions/AC';
import AE from './puppy-factions/AE';
import AM from './puppy-factions/AM';
import AS from './puppy-factions/AS';
import AdM from './puppy-factions/AdM';
import AoI from './puppy-factions/AoI';
import CD from './puppy-factions/CD';
import CSM from './puppy-factions/CSM';
import DG from './puppy-factions/DG';
import DRU from './puppy-factions/DRU';
import EC from './puppy-factions/EC';
import GC from './puppy-factions/GC';
import GK from './puppy-factions/GK';
import LoV from './puppy-factions/LoV';
import NEC from './puppy-factions/NEC';
import ORK from './puppy-factions/ORK';
import QI from './puppy-factions/QI';
import QT from './puppy-factions/QT';
import SM from './puppy-factions/SM';
import TAU from './puppy-factions/TAU';
import TL from './puppy-factions/TL';
import TS from './puppy-factions/TS';
import TYR from './puppy-factions/TYR';
import UA from './puppy-factions/UA';
import WE from './puppy-factions/WE';

export const puppyFactions = {
  AC,
  AE,
  AM,
  AS,
  AdM,
  AoI,
  CD,
  CSM,
  DG,
  DRU,
  EC,
  GC,
  GK,
  LoV,
  NEC,
  ORK,
  QI,
  QT,
  SM,
  TAU,
  TL,
  TS,
  TYR,
  UA,
  WE
};

export const translateLabels = labelTranslator(Object.values(puppyFactions));
