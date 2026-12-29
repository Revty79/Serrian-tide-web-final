import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Destination, Draft } from "./account-panel";
import { submitAccount, type AccountResult } from "./account-service";
import { Field, Remember } from "./fields";
import { passwordRule, readForm, usernameRule, validLength, type Errors } from "./validation";
import styles from "./account.module.css";

type FormProps = {
  view: Destination;
  draft: Draft;
  updateDraft: (change: Partial<Draft>) => void;
  select: (view: Destination) => void;
};

const submitLabel = {
  login: "Enter Serrian Tide",
  create: "Create Account",
  recover: "Send Recovery Link",
  reset: "Reset Password",
};

function Outcome({ state, select }: {
  state: "created" | "requested" | "reset" | "expired";
  select: FormProps["select"];
}) {
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => { message.current?.focus(); }, []);
  return (
    <div className={styles.outcome}>
      <div ref={message} tabIndex={-1} role={state === "expired" ? "alert" : "status"}>
        {state === "created" && <>
          <h2>Account creation preview</h2>
          <p>The form passed validation. This preview hasn’t created an account.</p>
        </>}
        {state === "requested" && <>
          <h2>Check your email</h2>
          <p>If an account uses that address, you’ll receive a link to reset your password.</p>
          <p className={styles.secondary}>This preview sends no email. Try a sample link below.</p>
        </>}
        {state === "reset" && <>
          <h2>Password reset preview</h2>
          <p>The sample reset was successful. Your real password hasn’t changed.</p>
        </>}
        {state === "expired" && <>
          <h2>Invalid or expired link</h2>
          <p>Request a new recovery link and use the most recent email to reset your password.</p>
        </>}
      </div>
      {state === "requested" && <>
        <button type="button" className={styles.submit} onClick={() => select("reset")}>Preview reset link</button>
        <button type="button" className={styles.link} onClick={() => select("expired")}>Preview expired link</button>
      </>}
      {state === "expired" && (
        <button type="button" className={styles.submit} onClick={() => select("recover")}>Request a new link</button>
      )}
      <button type="button" className={styles.link} onClick={() => select("login")}>Return to Login</button>
    </div>
  );
}

export function AccountForm({ view, draft, updateDraft, select }: FormProps) {
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AccountResult>();
  const [attempted, setAttempted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [length, setLength] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [revision, setRevision] = useState(0);

  // Keyed tabs discard the inputs. A document placed in the back/forward
  // cache can keep its DOM, so also clear revealed passwords on pagehide.
  useEffect(() => {
    function clear() {
      form.current?.querySelectorAll<HTMLInputElement>('input[name="password"], input[name="confirmation"]')
        .forEach((input) => { input.value = ""; });
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) {
        setRevision((value) => value + 1);
        setLength(0);
        setConfirming(false);
        setAttempted(false);
      }
    }
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  useEffect(() => {
    if (result?.status === "error") feedback.current?.focus();
  }, [result]);

  if (view === "expired") return <Outcome state="expired" select={select} />;
  if (result && result.status !== "error") return <Outcome state={result.status} select={select} />;

  const creating = view === "create";
  const resetting = view === "reset";
  const recovering = view === "recover";

  function check(element: HTMLFormElement) {
    if (view === "expired") return;
    const state = readForm(view, element);
    setLength(state.length);
    setConfirming(state.confirming);
    setErrors(state.errors);
    setResult(undefined);
    return state;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const element = event.currentTarget;
    const state = check(element);
    if (!state) return;
    setAttempted(true);
    const firstError = Object.keys(state.errors)[0];
    if (firstError) {
      element.querySelector<HTMLInputElement>('[name="' + firstError + '"]')?.focus();
      return;
    }
    setPending(true);
    try {
      setResult(await submitAccount(state.request));
    } catch {
      setResult({ status: "error", message: "Account services are unavailable. Please try again later." });
    } finally {
      setPending(false);
      setAttempted(false);
      setLength(0);
      setConfirming(false);
      setRevision((current) => current + 1);
    }
  }

  return (
    <form
      ref={form}
      method="post"
      noValidate
      aria-busy={pending}
      onSubmit={submit}
      onInput={(event) => check(event.currentTarget)}
    >
      <fieldset key={revision} className={styles.fields} disabled={pending}>
        {recovering && <p>Enter your account email. Follow the link in the email to choose a new password.</p>}
        {resetting && <p>Choose a new password and enter it twice to confirm it.</p>}
        {view === "login" && (
          <Field name="identifier" label="Username or Email" placeholder="Enter your username or email"
            autoComplete="username" defaultValue={draft.identifier} onEdit={(identifier) => updateDraft({ identifier })}
            error={attempted ? errors.identifier : undefined} />
        )}
        {creating && <>
          <Field name="name" label="Display Name" placeholder="Enter your display name"
            autoComplete="name" defaultValue={draft.name} onEdit={(name) => updateDraft({ name })}
            error={attempted ? errors.name : undefined} />
          <Field name="username" label="Username" placeholder="Choose a username"
            autoComplete="username" defaultValue={draft.username} onEdit={(username) => updateDraft({ username })}
            hint={usernameRule} error={attempted ? errors.username : undefined} />
        </>}
        {(creating || recovering) && (
          <Field name="email" label="Email Address" placeholder="Enter your email address" autoComplete="email"
            defaultValue={creating ? draft.email : draft.recoveryEmail}
            onEdit={(email) => updateDraft(creating ? { email } : { recoveryEmail: email })}
            error={attempted ? errors.email : undefined} />
        )}
        {!recovering && (
          <Field
            name="password"
            label={resetting ? "New Password" : "Password"}
            placeholder={view === "login" ? "Enter your password" : "Choose a password"}
            autoComplete={view === "login" ? "current-password" : "new-password"}
            error={attempted ? errors.password : undefined}
            hint={view !== "login" && !(attempted && errors.password) && (
              validLength(length) ? <span className={styles.pass}>✓ Length requirement met (8–128 characters)</span>
                : length > 128 ? <span className={styles.error}>Use at most 128 characters.</span>
                : length > 0 ? `Use 8–128 characters. ${8 - length} more needed.` : passwordRule
            )}
          />
        )}
        {(creating || resetting) && (
          <Field name="confirmation" label={resetting ? "Confirm New Password" : "Confirm Password"}
            autoComplete="new-password" placeholder="Repeat your password"
            error={attempted || confirming ? errors.confirmation : undefined}
            hint={confirming && !errors.confirmation && <span className={styles.pass}>✓ Passwords match</span>} />
        )}
        {view === "login" && (
          <div className={styles.options}>
            <Remember checked={draft.remember} onChange={(remember) => updateDraft({ remember })} />
            <button className={styles.link} type="button" onClick={() => select("recover")}>Forgot password?</button>
          </div>
        )}
        {result?.status === "error" && (
          <p ref={feedback} className={styles.error} role="alert" tabIndex={-1}>{result.message}</p>
        )}
        <button type="submit" className={styles.submit} aria-describedby={pending ? "progress" : undefined}>
          {pending ? "Checking…" : submitLabel[view]}
        </button>
      </fieldset>
      <div role="status" id="progress" className={styles.progress}>
        {pending && "Please wait while the form is checked."}
      </div>
      {(recovering || resetting) && (
        <button type="button" className={styles.link} onClick={() => select("login")}>Return to Login</button>
      )}
    </form>
  );
}
