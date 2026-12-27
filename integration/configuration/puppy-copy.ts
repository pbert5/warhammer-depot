// Native confirmation dialogs never enter the DOM. Keep the precise action,
// item name and any warning supplied by the caller intact in either mode.
export const puppyConfirmation = (ordinary: string): string =>
  typeof document !== 'undefined' && document.documentElement.dataset.puppyExtreme === 'true'
    ? `Are you sure, puppy girl? 🐾 The Council of Squeaky Toys requests a double sniff.\n\n${ordinary}`
    : ordinary;
