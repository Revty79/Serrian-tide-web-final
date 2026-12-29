export type AccountRequest =
  | { kind: "login"; identifier: string; password: string; remember: boolean }
  | { kind: "create"; name: string; username: string; email: string; password: string; confirmation: string }
  | { kind: "recover"; email: string }
  | { kind: "reset"; password: string; confirmation: string };

export type AccountResult =
  | { status: "error"; message: string }
  | { status: "authenticated" | "requested" | "reset" | "expired" | "valid" | "signed-out" };

export async function submitAccount(
  request: AccountRequest | { kind: "inspect" | "logout" }, token?: string,
): Promise<AccountResult> {
  const response = await fetch("/api/account", {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...request, token }),
  });
  const result: AccountResult = await response.json();
  if (["authenticated", "reset"].includes(result.status) && "BroadcastChannel" in window) {
    const channel = new BroadcastChannel("serrian-session");
    channel.postMessage("changed");
    channel.close();
  }
  return result;
}
