/**
 * src/pages/customer/AddressesPage.jsx – "My account → Addresses" (/account/addresses).
 *
 * WHAT: The customer's saved delivery addresses (max 5): list, add, edit, delete (with a
 *       confirmation) and "Set as default". The default address is pre-selected at checkout
 *       (branch 15).
 * UI STATES: loading (spinner) → error (message + "Try again") → empty ("No saved addresses")
 *       → success (a card per address). Every page should handle all four.
 * STATE: plain useState in this page. Nobody else needs the list at the same time, so a
 *       Redux slice would only add ceremony (see docs/mind-maps/12-account.md, "State").
 * TWO UPDATE STRATEGIES (explained in docs/concepts/11-form-state-and-update-strategies.md):
 *   - PESSIMISTIC (add, edit, delete): wait for the server, THEN change the screen. Safe and
 *     simple; the user sees a spinner for a moment.
 *   - OPTIMISTIC (set default): change the screen IMMEDIATELY, send the request, and undo the
 *     change ("roll back") if the server says no. Feels instant; worth it for small,
 *     almost-never-failing actions.
 * USED BY: routes/AppRoutes.jsx (behind ProtectedRoute, inside AccountLayout).
 */
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { addressApi } from '../../api/shopApi';
import { MAX_ADDRESSES } from '../../utils/constants';
import AddressForm from '../../components/checkout/AddressForm';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { FullPageSpinner } from '../../components/common/Spinner';

// One address as readable text. <address> is the HTML tag for contact information;
// `not-italic` undoes the browser's default italic style for it.
function AddressBlock({ address }) {
  return (
    <address className="text-sm leading-relaxed text-gray-700 not-italic">
      <span className="font-semibold text-gray-900">{address.fullName}</span> · {address.phone}
      <br />
      {address.addressLine1}
      {address.addressLine2 ? `, ${address.addressLine2}` : ''}
      <br />
      {address.city}, {address.province} {address.postalCode}
    </address>
  );
}

export default function AddressesPage() {
  const [addresses, setAddresses] = useState(null); // null = not loaded yet
  const [loadError, setLoadError] = useState(''); // '' = no error
  // Changing this number re-runs the loading effect below ("please fetch again")
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null); // null = form closed, {} = add, address = edit
  const [deleting, setDeleting] = useState(null); // the address waiting for "Delete?" confirm
  const [busy, setBusy] = useState(false); // a delete request is running

  // Load the list when the page opens (and again whenever reloadKey changes).
  useEffect(() => {
    // `ignore` protects against a slow answer arriving AFTER the user left the page (or after
    // a newer request started): we then simply drop it instead of setting stale state.
    let ignore = false;
    addressApi
      .list()
      .then((res) => {
        if (ignore) return;
        setAddresses(res.data);
        setLoadError('');
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message);
      });
    return () => {
      ignore = true; // the clean-up runs when the page unmounts or before the next run
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const retry = () => {
    setLoadError('');
    setAddresses(null); // back to the spinner while we try again
    reload();
  };

  // PESSIMISTIC: the form already waited for the server. Now fetch the list again, because
  // saving can also move the "default" flag between addresses and change the order.
  const handleSaved = () => {
    setEditing(null);
    reload();
  };

  // OPTIMISTIC update with rollback
  const makeDefault = async (id) => {
    const previous = addresses; // remember the old list, in case we must undo
    // 1) Change the screen now: only the chosen address is the default
    setAddresses(addresses.map((a) => ({ ...a, isDefault: a._id === id })));
    try {
      // 2) Ask the server. It answers with the whole, correctly sorted list → use it.
      const res = await addressApi.setDefault(id);
      setAddresses(res.data);
      toast.success(res.message); // "Default address updated"
    } catch (err) {
      // 3) The server said no → put the old list back and explain why
      setAddresses(previous);
      toast.error(err.message);
    }
  };

  // PESSIMISTIC delete: only after the confirmation AND the server's OK does the card vanish
  const remove = async () => {
    setBusy(true);
    try {
      const res = await addressApi.remove(deleting._id);
      toast.success(res.message); // "Address deleted"
      setDeleting(null);
      reload(); // if it was the default, the server picked a new default → fetch it
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false); // `finally` runs after success AND failure
    }
  };

  // ----- loading and error states -----
  if (loadError) {
    return (
      <EmptyState
        icon={MapPin}
        title="Could not load your addresses"
        message={loadError}
        action={<Button onClick={retry}>Try again</Button>}
      />
    );
  }
  if (!addresses) return <FullPageSpinner />;

  const full = addresses.length >= MAX_ADDRESSES; // the server refuses a 6th address

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2>Saved addresses</h2>
        {/* Hidden at the limit: a button that can only fail would be confusing */}
        {!full && (
          <Button onClick={() => setEditing({})}>
            <Plus size={16} aria-hidden="true" /> Add address
          </Button>
        )}
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          message="Add an address to speed up checkout."
        />
      ) : (
        // A real list (<ul>) so screen readers announce "list, 3 items"
        <ul aria-label="Saved addresses" className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a._id}>
              <Card className="h-full gap-0 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-sm font-semibold">{a.label}</span>
                  {a.isDefault && <Badge color="blue">Default</Badge>}
                </div>
                <AddressBlock address={a} />
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                  {/* aria-label adds WHICH address, because "Edit" alone is ambiguous in a list */}
                  <Button
                    variant="ghost"
                    className="min-h-9 px-2"
                    aria-label={`Edit ${a.label} address of ${a.fullName}`}
                    onClick={() => setEditing(a)}
                  >
                    <Pencil size={14} aria-hidden="true" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-9 px-2 text-danger"
                    aria-label={`Delete ${a.label} address of ${a.fullName}`}
                    onClick={() => setDeleting(a)}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </Button>
                  {!a.isDefault && (
                    <Button
                      variant="ghost"
                      className="min-h-9 px-2"
                      aria-label={`Set ${a.label} address of ${a.fullName} as default`}
                      onClick={() => makeDefault(a._id)}
                    >
                      <Star size={14} aria-hidden="true" /> Set as default
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-gray-500">
        {full
          ? `You have saved the maximum of ${MAX_ADDRESSES} addresses. Delete one to add another.`
          : `You can save up to ${MAX_ADDRESSES} addresses.`}
      </p>

      {/* One modal for both "add" and "edit": `editing._id` tells them apart */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? 'Edit address' : 'Add address'}
        size="max-w-2xl"
      >
        {editing && (
          <AddressForm
            address={editing._id ? editing : null}
            onCancel={() => setEditing(null)}
            onSaved={handleSaved}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete address?"
        message="This address will be removed from your account."
        confirmText="Delete"
        loading={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
