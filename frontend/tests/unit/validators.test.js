/**
 * Unit tests for the Zod schemas (src/utils/validators.js).
 * Pure functions: data in → { success, error } out. No React, no network.
 * Each schema must accept good data and give the SAME messages as the server for bad data.
 */
import { forgotSchema, loginSchema, registerSchema, resetSchema } from '../../src/utils/validators';

// Small helper: the first error message for a field (or undefined when valid)
const messageFor = (schema, data, field) => {
  const result = schema.safeParse(data);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
};

describe('loginSchema', () => {
  it('accepts a valid email and any non-empty password', () => {
    const result = loginSchema.safeParse({ email: ' ali@example.com ', password: 'x' });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe('ali@example.com'); // trimmed
  });

  it('requires the email and checks its format', () => {
    expect(messageFor(loginSchema, { email: '', password: 'x' }, 'email')).toBe(
      'Email is required',
    );
    expect(messageFor(loginSchema, { email: 'nope', password: 'x' }, 'email')).toBe(
      'Email is invalid',
    );
  });

  it('only checks that a password is present (no policy on login)', () => {
    expect(messageFor(loginSchema, { email: 'a@b.co', password: '' }, 'password')).toBe(
      'Password is required',
    );
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(true);
  });
});

describe('registerSchema', () => {
  const valid = {
    name: 'Ali Khan',
    email: 'ali@example.com',
    password: 'Secret123',
    confirmPassword: 'Secret123',
  };

  it('accepts valid data', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['A', 'Name must be 2–50 characters'],
    ['x'.repeat(51), 'Name must be 2–50 characters'],
    ['   ', 'Name must be 2–50 characters'], // only spaces → trimmed to empty
  ])('rejects the name %j', (name, message) => {
    expect(messageFor(registerSchema, { ...valid, name }, 'name')).toBe(message);
  });

  it.each([
    ['Ab1', 'Password must be 8–64 characters'],
    [`A1${'x'.repeat(63)}`, 'Password must be 8–64 characters'],
    ['12345678', 'Password must contain a letter and a number'],
    ['abcdefgh', 'Password must contain a letter and a number'],
  ])('enforces the password policy for %j', (password, message) => {
    expect(
      messageFor(registerSchema, { ...valid, password, confirmPassword: password }, 'password'),
    ).toBe(message);
  });

  it('reports a mismatch on the confirmPassword field', () => {
    expect(
      messageFor(registerSchema, { ...valid, confirmPassword: 'Other1234' }, 'confirmPassword'),
    ).toBe('Passwords do not match');
  });
});

describe('forgotSchema', () => {
  it('needs a valid email', () => {
    expect(forgotSchema.safeParse({ email: 'ali@example.com' }).success).toBe(true);
    expect(messageFor(forgotSchema, { email: 'bad' }, 'email')).toBe('Email is invalid');
  });
});

describe('resetSchema', () => {
  it('needs a policy-compliant password that matches its confirmation', () => {
    expect(
      resetSchema.safeParse({ password: 'Secret123', confirmPassword: 'Secret123' }).success,
    ).toBe(true);
    expect(
      messageFor(resetSchema, { password: 'short', confirmPassword: 'short' }, 'password'),
    ).toBe('Password must be 8–64 characters');
    expect(
      messageFor(resetSchema, { password: 'Secret123', confirmPassword: 'x' }, 'confirmPassword'),
    ).toBe('Passwords do not match');
  });
});
