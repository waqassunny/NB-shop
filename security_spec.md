# Security Specification — Naimal Enterprises

## 1. Data Invariants
1. **User Profile Ownership & Role Integrity**: A `/users/{userId}` document can only be created or read by the authenticated, email-verified user whose `request.auth.uid == userId` (or an admin). Self-registration strictly forces `role == 'customer'` and rejects self-assignment to `'admin'`.
2. **PII Isolation**: User profiles, orders, bulk quotations, and contact inquiries all contain personal emails, phone numbers, and shipping addresses; `get` and `list` operations on all four collections strictly require `resource.data.userId == request.auth.uid` (or `userId == request.auth.uid`) or `isAdmin()`. Blanket `isSignedIn()` reads/lists are forbidden.
3. **Order Lifecycle & Immutability**: Orders must be created with `status == 'pending'`, `userId == request.auth.uid`, bounded `items` (`size >= 1 && size() <= 25`), positive `totalAmount`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Terminal status `'delivered'` cannot be modified by non-admins.
4. **Quotation & Inquiry Integrity**: Bulk quotations and contact inquiries must bind `userId == request.auth.uid`, enforce initial status (`'submitted'` / `'new'`), enforce strict key allowlists (`hasAll` + `hasOnly`), and validate string lengths matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/orders/order_1`. Expected: `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role**: User creates `/users/{uid}` with `role: 'admin'`. Expected: `PERMISSION_DENIED`.
3. **Role Escalation Update**: User updates `/users/{uid}` changing `role` from `'customer'` to `'admin'`. Expected: `PERMISSION_DENIED`.
4. **Cross-User Order Spoofing**: User A attempts to create `/orders/order_2` with `userId: 'user_B'`. Expected: `PERMISSION_DENIED`.
5. **Cross-User PII Read**: User A attempts `get` on `/orders/order_owned_by_B` or `/users/user_B`. Expected: `PERMISSION_DENIED`.
6. **Unfiltered List Scrape**: User A queries `collection(db, 'orders')` without `where('userId', '==', userA)`. Expected: `PERMISSION_DENIED`.
7. **Shadow Ghost Field**: User creates `/bulkQuotes/q_1` with extra key `approvedDiscount: 90`. Expected: `PERMISSION_DENIED`.
8. **State Shortcutting**: User creates `/orders/order_3` with `status: 'delivered'`. Expected: `PERMISSION_DENIED`.
9. **Terminal State Tampering**: Non-admin attempts to update `/orders/order_delivered` changing `status` back to `'pending'`. Expected: `PERMISSION_DENIED`.
10. **ID Poisoning**: User attempts to create `/orders/bad$id!@#` or a 500-char document ID. Expected: `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: User creates `/orders/order_4` with a backdated `createdAt` timestamp != `request.time`. Expected: `PERMISSION_DENIED`.
12. **Unbounded Array Exhaustion**: User creates `/orders/order_5` with 30 items (`> 25`) or `/bulkQuotes/q_2` with 15 categories (`> 10`). Expected: `PERMISSION_DENIED`.
