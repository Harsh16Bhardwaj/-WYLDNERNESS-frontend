import { describe, expect, it } from 'vitest';
import canonicalValues from '../../fixtures/catalogue-preferences.json';
import {
  explorerOptions,
  selectedLabels,
  toggleValues,
} from '../../../src/features/preferences/options';

describe('canonical Explorer Profile mappings', () => {
  it('maps exactly the activities, conditions, seasons and durations in the catalogue', () => {
    for (const key of ['activities', 'conditions', 'seasons', 'tripDuration'] as const) {
      const canonical = new Set(canonicalValues[key]);
      expect(new Set(explorerOptions[key].flatMap((option) => option.values))).toEqual(
        canonical,
      );
    }

    expect(explorerOptions.collectionGroups.map((option) => option.values[0])).toEqual([
      'wear',
      'carry',
      'dwell',
    ]);
  });
  it('expands a presentation group and removes duplicate canonical values', () => {
    expect(toggleValues([], ['hiking', 'day-hiking', 'hill-walking'])).toEqual([
      'hiking',
      'day-hiking',
      'hill-walking',
    ]);
    expect(
      toggleValues(['hiking', 'backpacking'], ['hiking', 'day-hiking', 'hill-walking']),
    ).toEqual(['backpacking']);
    expect(
      selectedLabels(explorerOptions.activities, ['hill-walking', 'backpacking']),
    ).toEqual(['Hiking', 'Backpacking']);
  });
});
