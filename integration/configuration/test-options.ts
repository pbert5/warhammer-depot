import type { testChoices, Values } from './schema';

export type TestOptions = {
  [K in keyof typeof testChoices]: (typeof testChoices)[K][number];
};

export const testDefaults: TestOptions = {
  testFinish: 'soft',
  testDepth: '3',
  testTint: 'teal',
  testSwitch: 'soft',
  testButton: 'default',
  testLoader: 'chase',
  testFacets: 'true',
  testExpand: 'true',
  testPortraits: 'true',
  testPanels: 'true',
  testKeywords: 'true',
  testChecks: 'false',
  testGlass: 'true',
  testPills: 'false',
  testLabels: 'true'
};

// The configuration provider validates the sparse profile before it reaches the UI.
export function testOptions(values: Values): TestOptions {
  return { ...testDefaults, ...values };
}
