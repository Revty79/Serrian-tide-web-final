export type AccountRequest =
  | { kind: "login"; identifier: string; password: string; remember: boolean }
  | { kind: "create"; name: string; username: string; email: string; password: string }
  | { kind: "recover"; email: string }
  | { kind: "reset"; password: string };

export type AccountResult =
  | { status: "error"; message: string }
  | { status: "created" | "requested" | "reset" };

// Replace this function in the authentication pass. No transport, identity
// lookup, session or persistence belongs in the visual preview.
export async function submitAccount(request: AccountRequest): Promise<AccountResult> {
  if (process.env.NODE_ENV !== "development") {
    return { status: "error", message: "Account services are temporarily unavailable. Nothing was sent or saved." };
  }

  const kind = request.kind;
  await new Promise((resolve) => setTimeout(resolve, 600));
  switch (kind) {
    case "login":
      return { status: "error", message: "Development preview only. Sign-in is unavailable. No session was started." };
    case "create":
      return { status: "created" };
    case "recover":
      return { status: "requested" };
    case "reset":
      return { status: "reset" };
  }
}
