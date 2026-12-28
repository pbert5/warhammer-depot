import { useConfiguration } from '@/configuration/Provider';

// Discovery preference only. A saved fighter's edition still controls its rules.
export function useShowN23() {
  return useConfiguration().values.showN23 === 'true';
}
