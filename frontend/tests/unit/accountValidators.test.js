/**
 * Unit tests for the account schemas added in branch 12 (src/utils/validators.js):
 * profileSchema, changePasswordSchema and addressSchema.
 * Each must accept good data and give the SAME messages as the backend
 * (user.validation.js, address.validation.js).
 */
import { addressSchema, changePasswordSchema, profileSchema } from '../../src/utils/validators';
import { ADDRESS_LABELS, MAX_ADDRESSES, PROVINCES } from '../../src/utils/constants';

// The first error message for a field (or undefined when that field is valid)
const messageFor = (schema, data, field) => {
  const result = schema.safeParse(data);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
};

describe('account constants', () => {
  it('mirror the server lists and limit', () => {
    expect(PROVINCES).toEqual(['Punjab', 'Sindh', 'KPK', 'Balochistan', 'Islamabad', 'GB', 'AJK']);
    expect(ADDRESS_LABELS).toEqual(['Home', 'Work', 'Other']);
    expect(MAX_ADDRESSES).toBe(5);
    expect(Object.isFrozen(PROVINCES)).toBe(true); // nobody can push a typo into the list
  });
});

describe('profileSchema', () => {
  it('accepts a name with a valid phone, or an empty phone', () => {
    const result = profileSchema.safeParse({ name: '  Ali Khan ', phone: '03001234567' });
    expect(result.success).toBe(true);
    expect(result.data.name).toBe('Ali Khan'); // trimmed
    expect(profileSchema.safeParse({ name: 'Ali', phone: '' }).success).toBe(true);
  });

  it('checks the name length and the phone format', () => {
    expect(messageFor(profileSchema, { name: 'A', phone: '' }, 'name')).toBe(
      'Name must be 2–50 characters',
    );
    expect(messageFor(profileSchema, { name: 'x'.repeat(51), phone: '' }, 'name')).toBe(
      'Name must be 2–50 characters',
    );
    // 04… is a landline prefix, and 10 digits is too short
    ['04001234567', '0300123456', '+923001234567'].forEach((phone) =>
      expect(messageFor(profileSchema, { name: 'Ali', phone }, 'phone')).toBe(
        'Phone must be 03XXXXXXXXX',
      ),
    );
  });
});

describe('changePasswordSchema', () => {
  const valid = {
    currentPassword: 'anything',
    newPassword: 'NewSecret456',
    confirmPassword: 'NewSecret456',
  };

  it('accepts valid data', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it('requires the current password', () => {
    expect(
      messageFor(changePasswordSchema, { ...valid, currentPassword: '' }, 'currentPassword'),
    ).toBe('Current password is required');
  });

  it('applies the password policy to the new password', () => {
    const data = { ...valid, newPassword: 'short', confirmPassword: 'short' };
    expect(messageFor(changePasswordSchema, data, 'newPassword')).toBe(
      'Password must be 8–64 characters',
    );
    const noDigit = { ...valid, newPassword: 'onlyletters', confirmPassword: 'onlyletters' };
    expect(messageFor(changePasswordSchema, noDigit, 'newPassword')).toBe(
      'Password must contain a letter and a number',
    );
  });

  it('puts "Passwords do not match" under the confirmation', () => {
    expect(
      messageFor(
        changePasswordSchema,
        { ...valid, confirmPassword: 'Other1234' },
        'confirmPassword',
      ),
    ).toBe('Passwords do not match');
  });
});

describe('addressSchema', () => {
  const valid = {
    label: 'Home',
    fullName: 'Ali Khan',
    phone: '03001234567',
    addressLine1: 'House 12, Street 4',
    addressLine2: '',
    city: 'Lahore',
    province: 'Punjab',
    postalCode: '54000',
    isDefault: false,
  };

  it('accepts a valid address (addressLine2 and isDefault are optional)', () => {
    expect(addressSchema.safeParse(valid).success).toBe(true);
    // Without the two optional fields at all
    const required = { ...valid };
    delete required.addressLine2;
    delete required.isDefault;
    expect(addressSchema.safeParse(required).success).toBe(true);
  });

  it.each([
    ['label', 'Holiday', 'Label must be one of: Home, Work, Other'],
    ['fullName', 'A', 'Full name must be 2–60 characters'],
    ['fullName', 'x'.repeat(61), 'Full name must be 2–60 characters'],
    ['phone', '12345', 'Phone must be 03XXXXXXXXX'],
    ['addressLine1', 'abc', 'Address line 1 must be 5–120 characters'],
    ['addressLine2', 'x'.repeat(121), 'Address line 2 must be at most 120 characters'],
    ['city', ' L ', 'City must be 2–50 characters'],
    [
      'province',
      'Panjab',
      'Province must be one of: Punjab, Sindh, KPK, Balochistan, Islamabad, GB, AJK',
    ],
    ['postalCode', '5400', 'Postal code must be 5 digits'],
    ['postalCode', '54OOO', 'Postal code must be 5 digits'],
  ])('rejects %s = %j with the server message', (field, value, message) => {
    expect(messageFor(addressSchema, { ...valid, [field]: value }, field)).toBe(message);
  });
});
