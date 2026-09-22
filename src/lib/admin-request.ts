/** Reject unsuccessful saves so the editor keeps the user's entered content. */
export async function adminRequest(url: string, options: RequestInit): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error('Could not connect. Check your connection and try again. Your changes are still here.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new Error('Your session has expired. Sign in again before saving.');
    if (response.status === 403) throw new Error('You do not have permission to save this change.');
    throw new Error(typeof data?.error === 'string' ? data.error : 'Could not save your changes. Please try again.');
  }
  return data && typeof data === 'object' ? data : {};
}
