import configuration from './explorer-options.json';
import type { UserPreferences } from '../../redux/slices/auth-slice';

export const explorerOptions = configuration;

export const emptyPreferences = (): UserPreferences => ({
  activities: [],
  conditions: [],
  seasons: [],
  tripDuration: [],
  collectionGroups: [],
  experienceLevel: null,
});

export function toggleValues(current: string[], values: string[]) {
  return values.some((value) => current.includes(value))
    ? current.filter((value) => !values.includes(value))
    : [...new Set([...current, ...values])];
}

export function selectedLabels(
  options: {
    label: string;
    values: string[];
  }[],
  values: string[],
) {
  return options
    .filter((option) => option.values.some((value) => values.includes(value)))
    .map((option) => option.label);
}
