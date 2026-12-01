# src/components/checkout/

Pieces of the checkout flow. They live here because checkout (branch 15) is where they matter most, even when another page uses them first.

| File              | What it does                                                                                                                                                 | Used by                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `AddressForm.jsx` | Add/edit a delivery address (React Hook Form + `addressSchema`); saves via `addressApi.create`/`update`, shows server field errors, calls `onSaved(address)` | `AddressesPage` (12). Later: `CheckoutPage` (15) |
