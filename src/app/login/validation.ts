import type { AccountRequest } from "./account-service";

export type FieldName = "identifier" | "name" | "username" | "email" | "password" | "confirmation";
export type Errors = Partial<Record<FieldName, string>>;

export const usernameRule = "Permanent. Use 3–30 letters (A–Z), numbers, periods or underscores.";
export const passwordRule = "Use 8–128 characters.";

export function validLength(length: number) {
  return length >= 8 && length <= 128;
}

// The reference sign-up service uses Zod's standard email format.
const emailFormat = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9-]*\.)+[A-Z]{2,}$/i;
const emailExample = "Enter a complete email address, such as name@example.com.";

export function readForm(kind: AccountRequest["kind"], form: HTMLFormElement) {
  return validate(kind, new FormData(form));
}

export function validate(kind: AccountRequest["kind"], data: FormData) {
  const read = (field: FieldName) => String(data.get(field) ?? "");
  const password = read("password");
  const confirmation = read("confirmation");
  const email = read("email").trim().toLowerCase();
  const errors: Errors = {};
  let request: AccountRequest;

  if (kind === "login") {
    const identifier = read("identifier").trim().toLowerCase();
    if (!identifier) errors.identifier = "Enter your username or email address.";
    else if (identifier.includes("@") && !emailFormat.test(identifier)) errors.identifier = emailExample;
    if (!password) errors.password = "Enter your password.";
    else if (password.length > 128 || identifier.length > 254) errors.password = "Check the length of your sign-in details.";
    request = { kind, identifier, password, remember: data.has("remember") };
  } else if (kind === "recover") {
    request = { kind, email };
  } else if (kind === "create") {
    const name = read("name").trim();
    const username = read("username").trim();
    if (!name) errors.name = "Enter the name you want others to see.";
    else if (name.length > 128) errors.name = "Use up to 128 characters.";
    if (!username) errors.username = "Choose a username.";
    else if (!/^[a-z0-9_.]{3,30}$/i.test(username)) errors.username = "Check the length and characters in your username.";
    request = { kind, name, username, email, password, confirmation };
  } else {
    request = { kind, password, confirmation };
  }
  if (kind === "create" || kind === "recover") {
    if (!email) errors.email = "Enter your email address.";
    else if (email.length > 254 || !emailFormat.test(email)) errors.email = emailExample;
  }
  if (kind === "create" || kind === "reset") {
    if (!validLength(password.length)) errors.password = passwordRule;
    if (!confirmation) errors.confirmation = "Enter the same password again.";
    else if (password !== confirmation) errors.confirmation = "Passwords do not match.";
  }

  return { request, errors, length: password.length, confirming: Boolean(confirmation) };
}
