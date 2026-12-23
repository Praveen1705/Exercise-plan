# Verve Daily — Security Specification & Threat Model

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Every document under `/users/{userId}` and its subcollections (`dailyLogs`, `mealEntries`, `customExercises`, `prepTasks`) is accessible ONLY by the authenticated, email-verified user whose `request.auth.uid == userId` and `resource.data.ownerId == request.auth.uid`.
2. **Master Gate Relational Sync**: No subcollection document (`dailyLogs`, `mealEntries`, `customExercises`, `prepTasks`) can be created, read, updated, or deleted unless the parent profile document `/users/{userId}` exists.
3. **Immutable Identity & Temporal Integrity**: `ownerId` and `createdAt` (and `dateKey` on daily/meal logs) are immutable after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Volumetric & Schema Enforcement**: Every string has strict length bounds, every enum is allowlisted, every numeric macro/metric is range-bounded, every array is strictly capped (`.size() <= 25` / `<= 15`) with element type checks, and no extra shadow keys are permitted (`hasOnly`).
5. **Path ID Hardening**: All document IDs (`userId`, `dateId`, `entryId`, `exerciseId`, `taskId`) are validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. **Zero PII Exposure**: No email, phone, or physical address is stored in user documents, and blanket reads/lists are completely forbidden.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Fail with PERMISSION_DENIED)
1. **Cross-User Profile Read**: User B attempts `get` on `/users/userA`.
2. **Unverified Email Write**: User A with `email_verified: false` attempts to create `/users/userA`.
3. **Shadow Field Injection**: User A creates `/users/userA` with extra field `isAdmin: true`.
4. **Owner Spoofing**: User A creates `/users/userA/mealEntries/m1` with `ownerId: "userB"`.
5. **Orphaned Subcollection Write**: User A attempts to create `/users/userA/mealEntries/m1` before `/users/userA` exists.
6. **Client Timestamp Forgery**: User A creates `/users/userA/mealEntries/m1` with a backdated `createdAt`.
7. **Immutable Field Mutation**: User A updates `/users/userA/mealEntries/m1` changing `dateKey` or `createdAt`.
8. **Value Poisoning**: User A updates `/users/userA/mealEntries/m1` with `protein: "999g"` (wrong type) or `protein: 99999` (out of bounds).
9. **Resource Exhaustion / Giant String**: User A creates `/users/userA/mealEntries/m1` with a 10KB `name` string.
10. **ID Poisoning**: User A writes to `/users/userA/mealEntries/invalid$$id..hack`.
11. **Unbounded Array Flood**: User A updates `/users/userA/dailyLogs/2026-12-23` with 100 strings in `completedExerciseIds`.
12. **Blanket Collection Scrape**: User B attempts `list` on `/users/userA/mealEntries`.
