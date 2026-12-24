import catalogue from './catalogue.json';
import type { Edition } from './presets';

const skills: Record<string, [string, string]> = {
  'Nerves of Steel': ['4-nerves-of-steel', 'Pass a Cool test after a ranged hit to resist pinning.'],
  'Iron Jaw': ['6-iron-jaw', 'Gain two Toughness against melee weapons with AP –.'],
  Sprint: ['6-sprint', 'Double your movement on the second of two Move actions.'],
  Dodge: ['3-dodge', 'Roll a six to evade a wound. Blasts and templates allow movement instead.'],
  'Precision Shot': ['5-precision-shot', 'A natural six to hit at range bypasses armour unless the weapon has Blast.'],
  'Trick Shot': ['6-trick-shot', 'Ignore partial cover and engagement penalties when shooting. Full cover imposes only −1.'],
  Infiltrate: ['4-infiltrate', 'Deploy just before round one, out of sight and more than 6″ from enemies.']
};

export function RuleDetail({name, url, edition = '2023'}: {name:string; url?:string; edition?:Edition}) {
  const gear = catalogue.equipment.find((e) => e.name === name);
  const skill = skills[name];
  const modern = edition === '2026' || url?.includes('/n26/');
  const source = modern ? skill ? 'https://www.necroraw.com.ru/docs/n26/skills/' : url :
    skill ? 'https://www.necroraw.com.ru/docs/n17-n23/gang-fighters-and-their-weaponry/skills/#' + skill[0] : url;
  if (!gear && !source && !skill) return <span>{name}</span>;
  return <details className="min-w-0 text-sm [overflow-wrap:anywhere]">
    <summary className="focus-ring-primary cursor-pointer py-1 font-semibold text-accent">{name}</summary>
    <div className="grid gap-1 rounded-sm bg-surface-base p-2 text-xs text-body">
      {gear && <p>2023 catalogue · {gear.category} · {gear.cost} cr {gear.availability}</p>}
      {gear?.profiles.map((p,i) => <div key={i}>
        <strong>{p.name}</strong>
        <p>Range {p.short || '–'} / {p.long || '–'} · Hit {p.accuracyShort || '–'} / {p.accuracyLong || '–'}</p>
        <p>S {p.strength} · AP {p.ap} · D {p.damage} · Ammo {p.ammo}</p>
        {p.traits && <a className="underline" target="_blank" rel="noreferrer" href="https://www.necroraw.com.ru/docs/n17-n23/gang-fighters-and-their-weaponry/weapon-traits/">{p.traits}</a>}
      </div>)}
      {skill && !modern && <p>{skill[1]}</p>}
      {source && <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">Read {name} rules ↗</a>}
    </div>
  </details>;
}
