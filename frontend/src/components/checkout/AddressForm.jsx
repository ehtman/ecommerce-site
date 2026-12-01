/**
 * src/components/checkout/AddressForm.jsx – the "add / edit a delivery address" form.
 *
 * WHAT: Label, full name, phone, two address lines, city, province, postal code and a
 *       "make this my default" checkbox. It saves the address itself (POST or PUT) and then
 *       tells its parent through `onSaved(savedAddress)`.
 * WHY A SHARED COMPONENT? Two screens need the same form: the Addresses page (branch 12) and
 *       the checkout page (branch 15, "add a new address" without leaving checkout). That is
 *       why it lives in components/checkout/ and not inside AddressesPage.
 * FLOW: user types → Zod (addressSchema: the server's rules + messages) → addressApi.create
 *       or addressApi.update → toast → onSaved(res.data). Server field errors (400) appear
 *       under the matching input; other errors (e.g. "at most 5 addresses") as a toast.
 * PROPS:
 *   address  – null/undefined → "add" mode (empty form); an address object → "edit" mode
 *   onSaved  – called with the saved address after a successful request
 *   onCancel – optional; when given, a "Cancel" button is shown
 * USED BY: pages/customer/AddressesPage.jsx and pages/customer/CheckoutPage.jsx (in a Modal).
 * SEE: docs/concepts/07-forms-and-validation-rhf-zod.md and
 *      docs/concepts/11-form-state-and-update-strategies.md
 */
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { addressApi } from '../../api/shopApi';
import { addressSchema } from '../../utils/validators';
import { ADDRESS_LABELS, PHONE_HINT, PROVINCES } from '../../utils/constants';
import { applyServerErrors } from '../../utils/format';
import Input, { Checkbox, Select } from '../common/Input';
import Button from '../common/Button';

// The starting values of an EMPTY form. Every field gets a value ('' or false), so the form
// knows every field from the first render and "reset"/"dirty" checks work for all of them.
const EMPTY = {
  label: 'Home',
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  province: 'Punjab', // the most common choice, so most customers don't have to change it
  postalCode: '',
  isDefault: false,
};

// Copies ONLY the form fields from a saved address. The server's object also has _id, user,
// country, createdAt… which must not be sent back (the server would ignore them anyway).
// `??` = "use the right side when the left is null/undefined" (e.g. no addressLine2 saved).
const toFormValues = (address) =>
  Object.fromEntries(Object.keys(EMPTY).map((key) => [key, address[key] ?? EMPTY[key]]));

export default function AddressForm({ address, onSaved, onCancel }) {
  const isEdit = Boolean(address?._id); // edit an existing address, or add a new one?

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: isEdit ? toFormValues(address) : EMPTY,
  });

  const onSubmit = async (values) => {
    try {
      // Same form, two endpoints: PUT /addresses/:id when editing, POST /addresses when adding
      const res = isEdit
        ? await addressApi.update(address._id, values)
        : await addressApi.create(values);
      toast.success(res.message); // "Address added" / "Address updated" (the server's words)
      onSaved(res.data);
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "Postal code must be 5 digits" under its field
      toast.error(err.message);
    }
  };

  return (
    // sm:grid-cols-2 → two columns from 640px wide; one column on phones
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Select label="Label" error={errors.label?.message} {...register('label')}>
        {ADDRESS_LABELS.map((label) => (
          <option key={label}>{label}</option>
        ))}
      </Select>
      <Input
        label="Full name"
        autoComplete="name"
        error={errors.fullName?.message}
        {...register('fullName')}
      />
      <Input
        label="Phone"
        type="tel"
        // inputMode="numeric" opens the number keypad on phones (the value is still text)
        inputMode="numeric"
        autoComplete="tel"
        placeholder="03001234567"
        hint={PHONE_HINT}
        error={errors.phone?.message}
        {...register('phone')}
      />
      <Input
        label="City"
        autoComplete="address-level2"
        error={errors.city?.message}
        {...register('city')}
      />
      {/* sm:col-span-2 → the long address lines use the full width */}
      <div className="sm:col-span-2">
        <Input
          label="Address line 1"
          autoComplete="address-line1"
          placeholder="House 12, Street 4, Block B"
          error={errors.addressLine1?.message}
          {...register('addressLine1')}
        />
      </div>
      <div className="sm:col-span-2">
        <Input
          label="Address line 2 (optional)"
          autoComplete="address-line2"
          error={errors.addressLine2?.message}
          {...register('addressLine2')}
        />
      </div>
      <Select label="Province" error={errors.province?.message} {...register('province')}>
        {PROVINCES.map((province) => (
          <option key={province}>{province}</option>
        ))}
      </Select>
      <Input
        label="Postal code"
        inputMode="numeric"
        autoComplete="postal-code"
        placeholder="54000"
        error={errors.postalCode?.message}
        {...register('postalCode')}
      />
      <div className="sm:col-span-2">
        <Checkbox label="Make this my default address" {...register('isDefault')} />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {/* Rendered only when the parent passes onCancel (a modal does, an inline form may not) */}
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isEdit ? 'Save changes' : 'Add address'}
        </Button>
      </div>
    </form>
  );
}
