import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

describe('Backend setup smoke test', () => {
  it('responds with ok on GET /api/health', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        service: 'venuvia-backend',
        status: 'ok',
      },
    });
  });
});
