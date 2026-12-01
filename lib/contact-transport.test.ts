import { describe, it, expect, vi } from 'vitest';
import { CONTACT_RATE_LIMIT_MESSAGE, submitContact } from './contact-transport';
const fields = {name: 'Test User', email: 'test@example.com', subject: 'Test subject', message: 'Test message'};
const response = (ok: boolean, body: unknown) => ({ok, json: async () => body}) as Response;
describe('Contact transport', () => {
  it('uses AJAX endpoint and accepts explicit success', async () => {
    const request = vi.fn().mockResolvedValue(response(true, {success: 'true'}));
    await submitContact(fields, request);
    expect(request).toHaveBeenCalledWith(expect.stringContaining('/ajax/'), expect.objectContaining({method: 'POST'}));
    const body = JSON.parse(request.mock.calls[0][1].body);
    expect(body).toMatchObject({ ...fields, _honey: '' });
    expect(body).not.toHaveProperty('_captcha');
  });
  it('rejects HTTP errors', async () => {
    await expect(submitContact(fields, vi.fn().mockResolvedValue(response(false, {})))).rejects.toThrow();
  });
  it('rejects ambiguous responses', async () => {
    await expect(submitContact(fields, vi.fn().mockResolvedValue(response(true, {})))).rejects.toThrow();
  });
  it('reports a rate limit without accepting the submission', async () => {
    const request = vi.fn().mockResolvedValue(new Response('{}', { status: 429 }));
    await expect(submitContact(fields, request)).rejects.toThrow(CONTACT_RATE_LIMIT_MESSAGE);
  });
  it('propagates network failures', async () => {
    const request = vi.fn().mockRejectedValue(new TypeError('Network error'));
    await expect(submitContact(fields, request)).rejects.toThrow('Network error');
  });
  it('rejects explicit failure', async () => {
    await expect(submitContact(fields, vi.fn().mockResolvedValue(response(true, {success: 'false'})))).rejects.toThrow();
  });
});
