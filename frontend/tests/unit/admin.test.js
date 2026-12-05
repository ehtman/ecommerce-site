/**
 * Unit tests for the admin helpers (branch 17): the Zod schemas, downloadCsv,
 * categoryOptionLabel and the useRequest hook.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  categorySchema,
  couponSchema,
  productSchema,
  stockSchema,
} from '../../src/utils/validators';
import { categoryOptionLabel, downloadCsv } from '../../src/utils/format';
import useRequest from '../../src/hooks/useRequest';

// The first error message for a field, or undefined when the field is valid
const errorFor = (schema, data, field) =>
  schema.safeParse(data).error?.issues.find((i) => i.path[0] === field)?.message;

describe('categorySchema', () => {
  const valid = { name: 'Mugs', description: '', parent: '', sortOrder: '3', isActive: true };
  it('accepts a valid category and turns the sort order into a number', () => {
    expect(categorySchema.parse(valid).sortOrder).toBe(3);
  });
  it('checks name length and sort order', () => {
    expect(errorFor(categorySchema, { ...valid, name: ' a ' }, 'name')).toBe(
      'Name must be 2–50 characters',
    );
    expect(errorFor(categorySchema, { ...valid, sortOrder: '-1' }, 'sortOrder')).toBe(
      'Sort order must be at least 0',
    );
    expect(errorFor(categorySchema, { ...valid, sortOrder: '1.5' }, 'sortOrder')).toBe(
      'Sort order must be a whole number',
    );
  });
});

describe('productSchema', () => {
  const valid = {
    name: 'Ceramic Mug',
    description: 'A sturdy 350 ml ceramic mug.',
    brand: '',
    sku: ' hc-mug-1 ',
    price: '1200',
    compareAtPrice: '',
    category: 'cat1',
    stock: '5',
    isFeatured: false,
    isActive: true,
    specifications: [],
  };
  it('normalises SKU and numbers', () => {
    const parsed = productSchema.parse(valid);
    expect(parsed).toMatchObject({ sku: 'HC-MUG-1', price: 1200, stock: 5, compareAtPrice: '' });
  });
  it('rejects a bad SKU, a non-number price and too many specifications', () => {
    expect(errorFor(productSchema, { ...valid, sku: 'a b' }, 'sku')).toMatch(/^SKU may contain/);
    expect(errorFor(productSchema, { ...valid, price: 'abc' }, 'price')).toBe(
      'Price must be a number',
    );
    const specs = Array.from({ length: 21 }, () => ({ key: 'k', value: 'v' }));
    expect(errorFor(productSchema, { ...valid, specifications: specs }, 'specifications')).toBe(
      'At most 20 specifications',
    );
  });
  it('needs the compare-at price to be above the price', () => {
    expect(errorFor(productSchema, { ...valid, compareAtPrice: '1200' }, 'compareAtPrice')).toBe(
      'Compare-at price must be greater than price',
    );
    expect(productSchema.safeParse({ ...valid, compareAtPrice: '1500' }).success).toBe(true);
  });
});

describe('couponSchema', () => {
  const valid = {
    code: 'save10',
    description: '',
    type: 'percentage',
    value: '10',
    maxDiscount: '',
    minOrderAmount: '0',
    usageLimit: '',
    startsAt: '2026-01-01',
    expiresAt: '2026-12-31',
    isActive: true,
  };
  it('upper-cases the code and accepts empty optional limits', () => {
    expect(couponSchema.parse(valid)).toMatchObject({ code: 'SAVE10', value: 10, usageLimit: '' });
  });
  it('limits percentages to 90 but not fixed amounts', () => {
    expect(errorFor(couponSchema, { ...valid, value: '91' }, 'value')).toBe(
      'Percentage must be 1–90',
    );
    expect(couponSchema.safeParse({ ...valid, type: 'fixed', value: '500' }).success).toBe(true);
  });
  it('needs an expiry on or after the start', () => {
    expect(errorFor(couponSchema, { ...valid, expiresAt: '' }, 'expiresAt')).toBe(
      'Expiry date is required',
    );
    expect(errorFor(couponSchema, { ...valid, expiresAt: '2025-12-31' }, 'expiresAt')).toBe(
      'Expiry must be on or after the start date',
    );
  });
});

describe('stockSchema', () => {
  it('allows negative adjustments but not a negative "set"', () => {
    expect(stockSchema.parse({ mode: 'adjust', value: '-3', reason: 'Broken' }).value).toBe(-3);
    expect(errorFor(stockSchema, { mode: 'set', value: '-3', reason: 'Count' }, 'value')).toBe(
      'New stock cannot be negative',
    );
    expect(stockSchema.safeParse({ mode: 'set', value: '0', reason: 'Count' }).success).toBe(true);
  });
  it('refuses a change of 0, decimals and a short reason', () => {
    expect(errorFor(stockSchema, { mode: 'adjust', value: '0', reason: 'xyz' }, 'value')).toBe(
      'A change of 0 does nothing',
    );
    expect(errorFor(stockSchema, { mode: 'adjust', value: '1.5', reason: 'xyz' }, 'value')).toBe(
      'Enter a whole number',
    );
    expect(errorFor(stockSchema, { mode: 'adjust', value: '1', reason: 'ab' }, 'reason')).toBe(
      'Reason must be 3–100 characters',
    );
  });
});

describe('categoryOptionLabel', () => {
  it('marks sub-categories with a dash', () => {
    expect(categoryOptionLabel({ name: 'Kitchen', parent: null })).toBe('Kitchen');
    expect(categoryOptionLabel({ name: 'Mugs', parent: 'cat1' })).toBe('— Mugs');
  });
});

describe('downloadCsv', () => {
  it('escapes quotes, turns null into an empty cell and clicks a download link', async () => {
    const createObjectURL = vi.fn(() => 'blob:x');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      downloadCsv('test.csv', [
        ['Name', 'Note'],
        ['Mug "XL"', null],
      ]);
      expect(await createObjectURL.mock.calls[0][0].text()).toBe('"Name","Note"\n"Mug ""XL""",""');
      expect(click.mock.instances[0].download).toBe('test.csv');
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:x');
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});

describe('useRequest', () => {
  it('derives loading, returns data + meta, and reloads on demand', async () => {
    const request = vi.fn(() => Promise.resolve({ data: ['a'], meta: { page: 2, pages: 3 } }));
    const { result } = renderHook(() => useRequest(request));
    expect(result.current.loading).toBe(true);
    expect(result.current.meta).toEqual({ page: 1, pages: 1, total: 0 }); // safe default
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(['a']);
    expect(result.current.meta).toEqual({ page: 2, pages: 3 });

    act(() => result.current.reload());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keeps the last data and reports the error message', async () => {
    let fail = false;
    const request = vi.fn(() =>
      fail ? Promise.reject({ message: 'Boom' }) : Promise.resolve({ data: 1 }),
    );
    const { result } = renderHook(() => useRequest(request));
    await waitFor(() => expect(result.current.data).toBe(1));
    fail = true;
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.error).toBe('Boom'));
    expect(result.current.data).toBe(1);
  });

  it('ignores an outdated answer that arrives after a newer request (race condition)', async () => {
    let resolveOld;
    const oldRequest = () => new Promise((r) => (resolveOld = r)); // slow
    const newRequest = () => Promise.resolve({ data: 'new' }); // fast
    const { result, rerender } = renderHook(({ request }) => useRequest(request), {
      initialProps: { request: oldRequest },
    });
    rerender({ request: newRequest });
    await waitFor(() => expect(result.current.data).toBe('new'));
    await act(async () => resolveOld({ data: 'old' })); // the slow answer finally arrives…
    expect(result.current.data).toBe('new'); // …and is ignored
  });
});
