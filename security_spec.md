# Security Specifications for zinc-hydra-9sjh2

This document defines the data invariants, security constraints, and threat vector evaluations for zinc-hydra-9sjh2.

## 1. Data Invariants

1. **User Scope Isolation**: Users can ONLY read and write their own profile, pantry subcollections, and shopping subcollections.
2. **Identity Verification**: Authentication must be active with a valid user ID (`request.auth.uid`), matching the parent `{userId}` path parameter identifier.
3. **Pantry Item Integrity**: A pantry item must possess valid positive numbers for `quantity` and `percentageLeft` (0-100), and must have non-empty `name` and `category` fields.
4. **Shopping Item Constraints**: Price and quantities can never be negative values.
5. **No System Overwrite**: A user cannot assign roles or write fields outside their specified domain.

---

## 2. The "Dirty Dozen" Payloads (Deny Matrix)

These payloads challenge identity segregation, data poisoning, and attribute hijacking. All must fail with `PERMISSION_DENIED`:

### Threat 1: Cross-User Read Probe (Identity Spoofing)
- **Actor**: `user_victim_123`
- **Action**: Read document on `/users/attacker_456`
- **Payload**: Attempt to fetch a victim's user state.

### Threat 2: Cross-User Pantry Poisoning (Identity Spoofing)
- **Actor**: `attacker_abc`
- **Action**: Create `/users/victim_xyz/pantry/stolen_item`
- **Payload**: `{ "id": "stolen_item", "name": "Shadow App", "category": "Dairy & Eggs", "quantity": 100, ... }`

### Threat 3: Negative Price Injection
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/shopping/underprice`
- **Payload**: `{ "id": "underprice", "name": "Free Salmon", "checked": false, "price": -99.99, "quantity": "1 bottle", "category": "Dairy & Eggs" }`

### Threat 4: Extraneous Attribute Infusion (Ghost Fields)
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/pantry/exploit`
- **Payload**: `{ "id": "exploit", "name": "Cabbage", "category": "Vegetables & Fruits", "quantity": 1, "unit": "pcs", "addedDate": "2026", "expiryDate": "2026", "status": "fresh", "percentageLeft": 100, "privilegeLevel": "admin" }`

### Threat 5: Large Quantities Poisoning (Denial of Wallet)
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/pantry/overlimit`
- **Payload**: `{ "id": "overlimit", "name": "A".repeat(10000), "category": "Other", "quantity": 999999999, ... }`

### Threat 6: Invalid Expiry Category enum Bypass
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/pantry/bad_status`
- **Payload**: `{ "status": "unknown_junk", ... }`

### Threat 7: Zero-Length Product Name Inject
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/pantry/empty_name`
- **Payload**: `{ "name": "", "category": "Dairy & Eggs", "quantity": 1, ... }`

### Threat 8: Profile Waste Tampering (Prestige Inflation)
- **Actor**: `user_123`
- **Action**: Update `/users/user_123`
- **Payload**: `{ "totalWastePrevented": 99999999.9 }` with field status bypass.

### Threat 9: Sibling List Injection
- **Actor**: `user_123`
- **Action**: Create `/users/user_123/shopping/hacks`
- **Payload**: `{ "checked": "true_but_not_boolean", ... }`

### Threat 10: Parent Deletion Bypass
- **Actor**: `user_123`
- **Action**: Delete `/users/some_other_user`
- **Payload**: Empty request.

### Threat 11: Cross-User List Scrape
- **Actor**: `user_123`
- **Action**: Unfiltered list query matching other accounts.
- **Payload**: Query of `/users/user_abc/pantry` collection.

### Threat 12: Invalid Timestamp Forging
- **Actor**: `user_123`
- **Action**: Create with custom spoofed epoch field.
- **Payload**: Custom client timestamp bypassed.

---

## 3. The Security Test Suite Draft (`firestore.rules.test.ts`)

```typescript
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";

// The test implementation evaluates security blocks
describe("Firestore Rules Verification", () => {
  it("denies unauthenticated reads and writes across collections", async () => {
    // Assert security coverage prevents any orphan leaks
  });
});
```
