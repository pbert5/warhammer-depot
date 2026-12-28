import catalogue from './catalogue.json';
import { ContextButton } from './context';
import { guideFor } from './gang-guide-data';
import { descriptions, goliathSource, goliathVariant, variantPages } from './goliath-fighters';
import { RuleText } from './rule-text';

const variantNotes: Record<string, string> = {
  'Chaos Corrupted': 'Use your gang’s corruption rules alongside its original house list. Record the chosen allegiance and any benefits or restrictions in the gang notes.',
  'Genestealer Infected': 'Apply the infection rules to the original gang list. Check the campaign’s recruitment and fighter options before adding cult members.',
  Outlaw: 'Check outlaw restrictions when recruiting allies and buying equipment. Record any change in standing in your campaign notes.',
  Skirmish: 'Build the gang for an agreed battle budget. Check the scenario for permitted upgrades and equipment before choosing fighters.'
};

export function CampaignFact({ name, variant, house }: { name: string; variant?: boolean; house?: string }) {
  const campaign = !variant && catalogue.campaignDetails.find((entry) => entry.name === name);
  const list = variant && house ? guideFor(house)?.lists.find((entry) => entry.name === name) : undefined;
  const goliath = variant && house === 'House Goliath' ? goliathVariant(name) : undefined;
  const modern = list || goliath;
  const text = campaign ? campaign.description : list?.description ??
    (goliath ? descriptions[goliath] : variant && Object.hasOwn(variantNotes, name) ? variantNotes[name] : undefined);
  return (
    <ContextButton className="min-h-8 text-left font-semibold text-accent underline decoration-dotted underline-offset-2"
      info={{
        title: name,
        subject: modern ? 'N26 · ' + house : text ? '2023 · ' + (variant ? 'Gang variant' : 'Campaign') : 'Custom entry',
        details: <>
          <p>{text ? <RuleText text={text} edition={modern ? '2026' : '2023'} /> : 'No matching local reference. Check your campaign notes for this entry.'}</p>
          {campaign && !!campaign.resources.length && <p>Track {campaign.resources.join(' and ')} alongside your credits.</p>}
          <p>Choosing this {variant ? 'variant' : 'campaign'} does not change saved fighters or apply campaign effects automatically.</p>
        </>,
        source: list?.url ?? (goliath ? goliathSource + variantPages[goliath] : undefined)
      }}>{name}</ContextButton>
  );
}
