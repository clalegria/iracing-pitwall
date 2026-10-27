export async function apiCall(
  url: string,
  options?: RequestInit,
): Promise<{ ok: boolean; body: Record<string, unknown> }> {
  try {
    const res = await fetch(url, options);
    const body = await res.json().catch(() => ({
      error: `Server error ${res.status} — try restarting the backend`,
    }));
    return { ok: res.ok, body };
  } catch {
    return { ok: false, body: { error: "Network error — is the backend server running?" } };
  }
}
