import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  logout,
  profileUpdated,
  type User,
} from "../../redux/slices/auth-slice";
import {
  explorerOptions,
  selectedLabels,
} from "../../features/preferences/options";
import { profileSchema } from "../../features/auth/auth.schema";
import { apiRequest, toApiError } from "../../lib/api-client";
import { FormField } from "../../components/FormField";

const preferenceGroups = [
  { key: "activities", label: "Activities" },
  { key: "conditions", label: "Conditions" },
  { key: "seasons", label: "Seasons" },
  { key: "tripDuration", label: "Trip duration" },
  { key: "collectionGroups", label: "Collections" },
] as const;

export function ProfilePage() {
  const { user, error, mutationStatus } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    document.title = "Your account — WYLDERNESS";
  }, []);

  if (!user) {
    return null;
  }

  function startEditing() {
    if (!user) {
      return;
    }

    setFirstName(user.firstName);
    setLastName(user.lastName);
    setFields({});
    setSaveError("");
    setMessage("");
    setIsEditing(true);
  }



  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    //input vlaidation
    const parsed = profileSchema.safeParse({ firstName, lastName });
    setFields({});
    setSaveError("");
    // displays multiple valdiation errors
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errors[String(issue.path[0])] = issue.message;
      }
      setFields(errors);
      return;
    }
    setIsSaving(true);



    // save profile to backend
    try {
      const updatedUser = await apiRequest<User>("/users/me/profile", {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      dispatch(profileUpdated(updatedUser));
      setIsEditing(false);
      setMessage("Profile updated.");

    } catch (error) {
      const details = toApiError(error);
      setFields(details.fields ?? {});
      setSaveError(details.message);
      setMessage("");
    } finally {
      setIsSaving(false);
    }
  }

  /* Keep the account visible until logout is confirmed. */
  const signOut = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate("/", { replace: true });
    } catch {
    }
  };

  return (
    <section>
      <div className="relative mb-8 overflow-hidden rounded-lg bg-pine p-6 text-white sm:p-8">
        <div className="relative flex flex-wrap items-center gap-5">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-paper font-display text-2xl font-bold uppercase text-pine ring-4 ring-lichen ring-offset-4 ring-offset-pine"
            aria-hidden="true"
          >
            {user.firstName.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-medium tracking-tight">Hello, wanderer.</h1>
            <p className="mt-1 break-words text-sm text-white/80">{user.email}</p>
            <p className="mt-1 text-xs text-white/60">
              Member since{" "}
              {new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(
                new Date(user.createdAt),
              )}
            </p>
          </div>
          <button
          onClick={() => {
            void signOut();
          }}
          className="rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white/10"
          disabled={isSaving || mutationStatus === "loading"}
        >
          {mutationStatus === "loading" ? "Signing out…" : "Sign out"}
        </button>
        </div>
      </div>
      {error && (
        <div
          role="alert"
          className="mb-6 border border-rust p-4 text-sm text-rust"
        >
          {error.message}
        </div>
      )}
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        {[
          {
            to: "/account/addresses",
            title: "Manage addresses",
            text: "Add or edit your delivery addresses.",
            image: "/editorial/mountains.jpg",
          },
          {
            to: "/account/orders",
            title: "View and track orders",
            text: "Your order history and delivery updates.",
            image: "/editorial/camp.jpg",
          },
        ].map((shortcut) => (
          <Link
            key={shortcut.to}
            to={shortcut.to}
            className="card group flex items-center gap-4 p-4 transition hover:border-pine"
          >
            <img src={shortcut.image} alt="" className="h-16 w-24 shrink-0 rounded-md object-cover" />
            <span className="min-w-0">
              <span className="block font-display font-medium group-hover:text-pine">
                {shortcut.title} →
              </span>
              <span className="mt-1 block text-sm text-muted">{shortcut.text}</span>
            </span>
          </Link>
        ))}
      </div>
      <section className="card p-5 sm:p-6">
      <h2 className="mb-5 font-display text-lg font-medium">Account details</h2>
      {message && (
        <p role="status" className="mb-5 text-sm text-pine">
          {message}
        </p>
      )}
      {isEditing ? (
        <form onSubmit={saveProfile} className="space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              name="firstName"
              label="First name"
              value={firstName}
              error={fields.firstName}
              autoComplete="given-name"
              maxLength={80}
              disabled={isSaving}
              onChange={(event) => setFirstName(event.target.value)}
            />
            <FormField
              name="lastName"
              label="Last name"
              value={lastName}
              error={fields.lastName}
              autoComplete="family-name"
              maxLength={80}
              disabled={isSaving}
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>
          <p className="text-sm text-muted">Email: {user.email}</p>
          {saveError && (
            <p role="alert" className="text-sm text-clay">
              {saveError}
            </p>
          )}
          <div className="flex gap-5">
            <button className="button-primary" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              className="text-link"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <dl className="grid gap-5 sm:grid-cols-2">
            {[
              ["First name", user.firstName],
              ["Last name", user.lastName],
              ["Email address", user.email],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="mb-2 text-sm font-medium">{label}</dt>
                <dd className="min-h-12 break-words rounded-lg border border-line bg-canvas px-4 py-3 text-base">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <button
            className="text-link mt-5"
            onClick={startEditing}
            disabled={mutationStatus === "loading"}
          >
            Edit profile
          </button>
        </>
      )}
      </section>
      <section className="card mt-6 p-5 sm:p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-medium">Your kind of outside</h2>
            <p className="mt-2 text-sm text-muted">
              The interests you have shared with WYLDERNESS.
            </p>
          </div>
          <Link to="/account/preferences" className="text-link">
            Edit preferences
          </Link>
        </div>
        {user.preferences ? (
          <dl className="grid gap-6 sm:grid-cols-2">
            {preferenceGroups.map(({ key, label }) => (
              <div key={key}>
                <dt className="mb-2 text-sm font-medium">{label}</dt>
                <dd className="text-sm leading-relaxed text-muted">
                  {selectedLabels(
                    explorerOptions[key],
                    user.preferences![key],
                  ).join(", ") || "No specific preference"}
                </dd>
              </div>
            ))}
            <div>
              <dt className="mb-2 text-sm font-medium">Experience</dt>
              <dd className="text-sm text-muted">
                {explorerOptions.experienceLevel.find(
                  (option) =>
                    option.value === user.preferences?.experienceLevel,
                )?.label ?? "No specific preference"}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm leading-relaxed text-muted">
            You haven’t chosen any interests yet. Add them whenever you feel
            like exploring a little further.
          </p>
        )}
      </section>
    </section>
  );
}
