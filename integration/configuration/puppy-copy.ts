// Native confirmation dialogs never enter the DOM. Keep the precise action,
// item name and any warning supplied by the caller intact in either mode.
export function puppyConfirmation(ordinary: string): string {
  if (typeof document === 'undefined') return ordinary;
  const { orkExtreme, puppyExtreme } = document.documentElement.dataset;
  if (orkExtreme === 'true')
    return `OI, BOSS! Ya sure? Even da Mek can’t weld dis back on.\n\n${ordinary}`;
  if (puppyExtreme === 'true')
    return `Are you sure, puppy girl? 🐾 The Council of Squeaky Toys requests a double sniff.\n\n${ordinary}`;
  return ordinary;
}
