/**
 * tests/msw/server.js – starts MSW in Node.js (the "server" mode used by Vitest).
 *
 * setupServer() intercepts requests at Node's network level, so axios (running in jsdom)
 * is answered by our handlers. tests/setup.js starts it before the tests and resets it
 * after each one.
 */
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
