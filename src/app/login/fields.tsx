import { useState, type ReactNode } from "react";
import { useHint } from "@/help/use-hint";
import { rememberHint } from "@/help/guides";
import type { FieldName } from "./validation";
import styles from "./account.module.css";

type FieldProps = {
  name: FieldName;
  label: string;
  placeholder: string;
  autoComplete: "username" | "email" | "name" | "current-password" | "new-password";
  defaultValue?: string;
  onEdit?: (value: string) => void;
  error?: string;
  hint?: ReactNode;
};

export function Field({ name, label, placeholder, autoComplete, defaultValue, onEdit, error, hint }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const secret = name === "password" || name === "confirmation";
  const id = "account-" + name;
  const action = visible ? "Hide" : "Show";
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control}>
        <input
          id={id}
          name={name}
          placeholder={placeholder}
          defaultValue={defaultValue}
          onChange={onEdit && ((event) => onEdit(event.target.value))}
          type={secret && !visible ? "password" : name === "email" ? "email" : "text"}
          autoComplete={autoComplete}
          autoCapitalize={name === "name" ? "words" : "none"}
          spellCheck={false}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={hint || error ? id + "-note" : undefined}
        />
        {secret && (
          <button
            type="button"
            aria-label={action + " " + label.toLowerCase()}
            aria-controls={id}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {action}
          </button>
        )}
      </div>
      <div id={id + "-note"} className={styles.note} aria-live="polite">
        {hint}
        {error && <span className={styles.error}>{error}</span>}
      </div>
    </div>
  );
}

export function Remember({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  // Leave the submit button directly below the options row unobstructed.
  const { triggerProps, description } = useHint(rememberHint, { clickable: true, gap: 76 });
  return (
    <div className={styles.remember}>
      <label>
        <input type="checkbox" name="remember" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        Remember Me
      </label>
      <button type="button" aria-label="About Remember Me" {...triggerProps}>
        <span aria-hidden="true">?</span>
      </button>
      {description}
    </div>
  );
}
