import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { safeReturnPath } from '../../lib/navigation';
import { FiCompass } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import {
  clearAuthError,
  savePreferences,
  skipOnboarding,
  type UserPreferences,
} from '../../redux/slices/auth-slice';
import {
  explorerOptions as options,
  emptyPreferences,
  toggleValues,
} from '../../features/preferences/options';
import { PreferenceGroup } from '../../features/preferences/PreferenceGroup';

const headings = ['Find your wild.', 'Beyond the forecast.', 'Make it your expedition.'];
const descriptions = [
  'What takes you beyond the everyday?',
  'Every landscape has its own character.',
  'Gear for the way you explore.',
];
const steps = ['The Pursuit', 'The Elements', 'The Expedition'];

export function ExplorerPage({ edit = false }: { edit?: boolean }) {
  const [search] = useSearchParams();
  const returnTo = safeReturnPath(search.get('redirect') ?? search.get('returnTo'));
  // Keep selections local until explicit save, including when moving between steps.
  const { user, error, mutationStatus } = useAppSelector((state) => state.auth);
  const [wasPendingOnEntry] = useState(user?.onboardingStatus === 'pending');
  const [draft, setDraft] = useState<UserPreferences>(
    () => user?.preferences ?? emptyPreferences(),
  );
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const pending = mutationStatus === 'loading';
  useEffect(() => {
    dispatch(clearAuthError());
    document.title = `${edit ? 'Explorer preferences' : 'Find your wild'} — WYLDERNESS`;
  }, [dispatch, edit]);
  const toggle = (
    key: 'activities' | 'conditions' | 'seasons' | 'tripDuration' | 'collectionGroups',
    values: string[],
  ) =>
    setDraft((current) => ({
      ...current,
      [key]: toggleValues(current[key], values),
    }));
  const save = async () => {
    if (pending) {
      return;
    }

    try {
      await dispatch(savePreferences(draft)).unwrap();
      if (!edit && returnTo !== '/') {
        navigate(returnTo, { replace: true });
        return;
      }
      setComplete(true);
      window.scrollTo(0, 0);
    } catch {
      /* Show the stored API error; retain the draft. */
    }
  };
  const skip = async () => {
    if (pending) {
      return;
    }

    try {
      await dispatch(skipOnboarding()).unwrap();
      navigate(returnTo, { replace: true });
    } catch {
      /* Retain draft so failed saves can be retried. */
    }
  };

  // Saving changes the shared user before the completion screen is ready.
  // Only skip this wizard when it was already finished before this visit.
  if (!edit && !wasPendingOnEntry && user?.onboardingStatus !== 'pending') {
    return <Navigate to={returnTo.startsWith('/onboarding') ? '/' : returnTo} replace />;
  }

  if (complete) {
    return (
      <section className="completion-photo relative mx-3 my-6 overflow-hidden bg-ink px-6 py-24 text-center text-white sm:mx-6 sm:py-32">
        <img
          src="/editorial/mountains.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative z-10 mx-auto max-w-xl">
          <FiCompass
            size={54}
            strokeWidth={1}
            className="mx-auto mb-8 text-lichen"
            aria-hidden="true"
          />
          <p className="eyebrow mb-5">YOUR EXPLORER PROFILE / SAVED</p>
          <h1 className="campaign-heading text-6xl sm:text-7xl">The mountains await.</h1>
          <p className="mb-9 mt-6 text-lg">Your world, your wilderness.</p>
          <Link
            to={edit ? '/account/profile' : '/'}
            className="inline-flex items-center gap-4 bg-paper px-6 py-4 text-sm text-ink"
          >
            {edit ? 'Back to your profile' : 'Explore your gear'}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={edit ? 'py-0' : 'onboarding-shell'}>
      {!edit && (
        <aside className="hidden md:block">
          <p className="mb-5 text-sm text-muted">Your WYLDERNESS starts here.</p>
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Make room for a little more outside.
          </h2>
          <p className="mb-7 mt-5 text-base leading-relaxed text-muted">
            A few interests, a few possibilities. Settle into your own way of exploring. You
            can change all of this later.
          </p>
          <img
            src="/editorial/mountains.jpg"
            alt="Open mountain country"
            className="h-64 w-full object-cover"
          />
          <p className="mt-5 text-xs text-muted">Wilderness, considered.</p>
        </aside>
      )}
      <div className="min-w-0">
        <div className="mb-7 flex items-center justify-between gap-4 border-b border-line pb-5">
          <p className="text-xs font-medium text-muted">
            {edit ? 'YOUR EXPLORER PREFERENCES' : 'ABOVE THE TREELINE / EXPLORER PROFILE'}
          </p>
          {edit ? (
            <Link to="/account/profile" className="text-sm underline">
              Back to profile
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                void skip();
              }}
              disabled={pending}
              className="text-sm text-muted underline"
            >
              Skip onboarding
            </button>
          )}
        </div>
        {!edit && (
          <ol className="mb-10 grid grid-cols-3 gap-3">
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={step === index ? 'step' : undefined}
                className={`border-t-2 pt-3 ${index <= step ? 'border-ink text-ink' : 'border-line text-muted'}`}
              >
                <span className="eyebrow">0{index + 1}</span>
                <span className="mt-2 block text-xs sm:text-sm">{label}</span>
              </li>
            ))}
          </ol>
        )}
        <header className="mb-8">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {edit ? 'Your way, your wilderness.' : headings[step]}
          </h1>
          <p className="mt-4 text-muted">
            {edit
              ? 'A few considered choices. Change them whenever your next adventure changes.'
              : descriptions[step]}
          </p>
          <p className="mt-3 text-xs text-muted">
            Choose as many as you like. Every question is optional.
          </p>
        </header>
        {error && (
          <div role="alert" className="mb-6 border border-clay p-4 text-sm text-rust">
            {error.message}
          </div>
        )}
        <div className="space-y-9">
          {(edit || step === 0) && (
            <PreferenceGroup
              title="What calls you outside?"
              options={options.activities}
              selected={draft.activities}
              onToggle={(values) => toggle('activities', values)}
              disabled={pending}
            />
          )}
          {(edit || step === 1) && (
            <>
              <PreferenceGroup
                title="Weather & terrain"
                options={options.conditions}
                selected={draft.conditions}
                onToggle={(values) => toggle('conditions', values)}
                disabled={pending}
              />
              <PreferenceGroup
                title="Preferred seasons"
                options={options.seasons}
                selected={draft.seasons}
                onToggle={(values) => toggle('seasons', values)}
                compact
                disabled={pending}
              />
            </>
          )}
          {(edit || step === 2) && (
            <>
              <PreferenceGroup
                title="Preferred trip duration"
                options={options.tripDuration}
                selected={draft.tripDuration}
                onToggle={(values) => toggle('tripDuration', values)}
                compact
                disabled={pending}
              />
              <fieldset>
                <legend className="mb-4 text-sm font-medium">Your experience</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {options.experienceLevel.map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center gap-3 border p-4 text-sm ${draft.experienceLevel === option.value ? 'border-ink bg-accent-light' : 'border-control bg-transparent'}`}
                    >
                      <input
                        type="radio"
                        name="experience"
                        value={option.value}
                        checked={draft.experienceLevel === option.value}
                        disabled={pending}
                        onChange={() =>
                          setDraft((current) => ({
                            ...current,
                            experienceLevel:
                              option.value as UserPreferences['experienceLevel'],
                          }))
                        }
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      experienceLevel: null,
                    }))
                  }
                  disabled={pending}
                  className="mt-3 text-xs text-muted underline"
                >
                  No specific experience preference
                </button>
              </fieldset>
              <PreferenceGroup
                title="Your collection interests"
                options={options.collectionGroups}
                selected={draft.collectionGroups}
                onToggle={(values) => toggle('collectionGroups', values)}
                disabled={pending}
              />
            </>
          )}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          {!edit && step > 0 ? (
            <button
              className="button-secondary"
              disabled={pending}
              onClick={() => setStep((value) => value - 1)}
            >
              Previous
            </button>
          ) : (
            <span className="text-xs text-muted">Wilderness, considered.</span>
          )}
          <div className="flex items-center gap-5">
            {!edit && step < 2 && (
              <button
                className="text-sm text-muted underline"
                disabled={pending}
                onClick={() => setStep((value) => value + 1)}
              >
                Skip step
              </button>
            )}
            {!edit && step < 2 ? (
              <button
                className="button-primary"
                disabled={pending}
                onClick={() => {
                  setStep((value) => value + 1);
                  window.scrollTo(0, 0);
                }}
              >
                Continue
              </button>
            ) : (
              <button
                className="button-primary"
                disabled={pending}
                onClick={() => {
                  void save();
                }}
              >
                {pending ? 'Saving…' : edit ? 'Save preferences' : 'Complete your profile'}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
