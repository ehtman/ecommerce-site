import { api } from '../helpers/factories.js';
import { clearTestDB, closeTestDB, connectTestDB } from '../helpers/db.js';
import { outbox } from '../../src/emails/sendEmail.js';
import env from '../../src/config/env.js';

beforeAll(connectTestDB);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('POST /api/contact', () => {
  it('sends a validated message to support with the visitor as reply-to', async () => {
    const response = await api().post('/api/contact').send({
      name: '<Customer>',
      email: 'customer@example.com',
      subject: 'Order question',
      message: 'Please help me with my recent order.',
    });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Your message has been sent');
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({
      to: env.SUPPORT_EMAIL,
      replyTo: 'customer@example.com',
    });
    expect(outbox[0].html).toContain('&lt;Customer&gt;');
  });

  it('rejects invalid input without sending an email', async () => {
    const response = await api().post('/api/contact').send({
      name: 'A',
      email: 'not-an-email',
      subject: 'Hi',
      message: 'Short',
    });

    expect(response.status).toBe(400);
    expect(outbox).toHaveLength(0);
  });
});
