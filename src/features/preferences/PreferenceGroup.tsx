import type { IconType } from 'react-icons';
import { FiCompass, FiCloudRain, FiCloud, FiSun, FiWind, FiCheck } from 'react-icons/fi';
import {
  GiHiking,
  GiMountains,
  GiCampingTent,
  GiSnowflake1,
  GiCommercialAirplane,
  GiBackpack,
  GiRunningShoe,
  GiCycling,
} from 'react-icons/gi';

const icons: Record<string, IconType> = {
  hiking: GiHiking,
  mountain: GiMountains,
  camp: GiCampingTent,
  winter: GiSnowflake1,
  travel: GiCommercialAirplane,
  backpack: GiBackpack,
  running: GiRunningShoe,
  cycling: GiCycling,
  rain: FiCloudRain,
  cloud: FiCloud,
  sun: FiSun,
  wind: FiWind,
};

interface Option {
  label: string;
  values: string[];
  icon?: string;
  image?: string;
}

export function PreferenceGroup({
  title,
  options,
  selected,
  onToggle,
  compact = false,
  disabled = false,
}: {
  title: string;
  options: Option[];
  selected: string[];
  onToggle: (values: string[]) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  let groupLayout = 'grid grid-cols-2 gap-3';
  if (compact) {
    groupLayout = 'flex flex-wrap gap-3';
  } else if (options.some((option) => option.image)) {
    groupLayout = 'grid grid-cols-3 gap-3';
  }

  return (
    <fieldset>
      <legend className="mb-4 text-sm font-medium">{title}</legend>
      <div className={groupLayout}>
        {options.map((option) => {
          const active = option.values.some((value) => selected.includes(value));
          const Icon = icons[option.icon ?? ''] ?? FiCompass;
          let optionLayout = 'flex min-h-20 items-center gap-3 p-3 sm:p-4';

          if (compact) {
            optionLayout = 'px-4 py-3 text-sm';
          } else if (option.image) {
            optionLayout = 'overflow-hidden p-3';
          }

          const selectionStyle = active
            ? 'border-ink bg-accent-light text-ink'
            : 'border-control bg-transparent text-ink hover:border-ink';

          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onToggle(option.values)}
              className={`preference-option relative border text-left ${optionLayout} ${selectionStyle}`}
            >
              {option.image && (
                <img
                  src={option.image}
                  alt=""
                  className="mb-4 aspect-square w-full object-cover"
                />
              )}
              {!compact && !option.image && (
                <Icon
                  size={28}
                  strokeWidth={1.2}
                  className="shrink-0 text-ink"
                  aria-hidden="true"
                />
              )}
              <span className="block min-w-0 break-words text-sm font-medium">
                {option.label}
              </span>
              {active && (
                <FiCheck className="absolute right-2 top-2 text-ink" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
