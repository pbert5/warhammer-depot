export const ARMOUR_SAVE =
  'Roll a D6 for the armour save. Apply the attacking weapon’s AP to the roll and meet or beat the number shown to prevent the damage.';

export const MODEL_STATS = [
  ['M', 'm', 'Move', 'The maximum distance this model can travel in a Normal Move. A dash means this model cannot move after it is set up.'],
  ['T', 't', 'Toughness', 'Compare the attacking weapon’s Strength with this model’s Toughness to find the wound roll needed.'],
  ['Sv', 'sv', 'Save', ARMOUR_SAVE],
  ['W', 'w', 'Wounds', 'This is how many wounds the model starts with. Each point of damage it suffers removes one wound. The model is destroyed at zero wounds.'],
  ['Ld', 'ld', 'Leadership', 'Roll 2D6 for a Leadership test, including Battle-shock. Pass if the total meets or beats at least one model’s Leadership threshold in the unit.'],
  ['OC', 'oc', 'Objective Control', 'This is how much the model contributes to controlling a nearby objective. A Battle-shocked model contributes no Objective Control.']
] as const;

export const INVULNERABLE_SAVE =
  'A save also succeeds if the die meets this threshold before applying Armour Penetration. An unmodified 1 always fails.';
