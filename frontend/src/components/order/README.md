# src/components/order/

Display-only pieces for anything that shows an order. They never calculate money: every number comes from the server.

| File             | Exports                                                                                                                                                                                                                     | Used by                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `OrderParts.jsx` | `OrderTimeline` (status history, newest = `aria-current="step"`, admins shown as "store"), `OrderItems` (snapshot items), `OrderTotals` (items − discount + shipping = total; also fits the coupon preview), `AddressBlock` | CheckoutPage, OrderDetailPage (admin order page in 17) |
