# Noyon Shop BD — Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped verified admin (`hridoyahmednoyon004@gmail.com` with `email_verified == true`) or users with a document at `/admins/{request.auth.uid}` can manage products, store settings, admin records, or fulfill orders.
2. **Order Ownership & Integrity**: An order can only be created by a verified signed-in user where `incoming().userId == request.auth.uid`, referencing an existing `/products/{productId}` document, starting at `status: 'pending'` with empty `adminNote` and `deliveryRef`, and using server timestamp `request.time`.
3. **PII Isolation**: Orders contain `userEmail`, `customerPhone`, and `senderNumber`. Only the order owner (`existing().userId == request.auth.uid`) or an admin can `get` or `list` those orders. User profiles contain private account references and are restricted to owner or admin.
4. **Terminal State Locking**: Once an order reaches `completed` or `cancelled`, non-admin users cannot alter it. Customers may only cancel their own `pending` orders (`status` and `updatedAt` only).
5. **Catalog Protection**: Public visitors can read `/products/{productId}`, `/settings/store`, and `/reviews/{reviewId}`, but cannot write, modify, or delete them.
6. **No Self-Assigned Roles**: Creating `/users/{userId}` strictly enforces `role == 'customer'`. Users cannot update their own `role` field.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Order**: Authenticated user `A` submits order with `userId: "user_B"`. -> DENIED.
2. **Privilege Escalation on Profile**: User creates `/users/uid` with `role: "admin"`. -> DENIED.
3. **Shadow Field Injection on Order**: User includes `isPaid: true` or `verified: true` on create. -> DENIED (`hasOnly`).
4. **Status Bypass on Order Create**: User creates order directly with `status: "completed"`. -> DENIED.
5. **Email Spoofing Admin**: Token has `email: "hridoyahmednoyon004@gmail.com"` with `email_verified: false`. -> DENIED.
6. **PII Scraping List Query**: Authenticated customer attempts `list` on `/orders` without matching `userId == request.auth.uid`. -> DENIED.
7. **Orphan Product Reference**: Order submitted with non-existent `productId: "fake_id"`. -> DENIED (`exists()`).
8. **ID Poisoning**: Document created with 200-char or invalid symbol ID `../admin!@#`. -> DENIED (`isValidId`).
9. **Value Poisoning on Update**: Admin or user tries to update `status` to a 10KB string or boolean. -> DENIED (`isValidOrder`).
10. **Client Timestamp Tampering**: Order created with forged `createdAt` far in the past/future. -> DENIED (`request.time`).
11. **Terminal State Tampering**: Customer attempts to change a `completed` order back to `pending`. -> DENIED.
12. **Catalog Tampering**: Regular customer tries to update product prices in `/products/ff-bd`. -> DENIED.
