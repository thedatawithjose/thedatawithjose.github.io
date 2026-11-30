export const CONTACT_EMAIL = 'datawithjose@outlook.com';
export const CONTACT_RATE_LIMIT_MESSAGE = 'Too many attempts. Wait and try again, or use the email link on this page.';

export async function submitContact(fields: Record<string, string>, request: typeof fetch = fetch) {
  const response = await request('https://formsubmit.co/ajax/' + CONTACT_EMAIL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...fields, _subject: fields.subject || 'Website inquiry', _honey: '' }),
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 429) throw new Error(CONTACT_RATE_LIMIT_MESSAGE);
  if (!response.ok) throw new Error('Contact service rejected request');
  const result = await response.json();
  if (result?.success !== true && result?.success !== 'true') throw new Error('Contact service did not confirm acceptance');
  return result;
}
