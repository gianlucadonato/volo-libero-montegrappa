-- #188, expand step. Safe to apply before or after the deploy: no version
-- reads `role = MEMBER` (membership comes from `user_membership`, see
-- helpers/isSocio.ts), and every email is already lowercase.

-- `MEMBER` meant "paid once, at some point", and nothing writes it any more.
-- The contract step removes it from the `UserRole` enum, which needs every
-- row off it first.
UPDATE "users" SET "role" = 'USER' WHERE "role" = 'MEMBER';

-- better-auth lowercases emails on sign-up and sign-in, and nothing else
-- writes them. Enforcing it makes the existing unique index on `email`
-- case-insensitive: `Foo@x.it` and `foo@x.it` can no longer be two accounts.
-- Fails, changing nothing, if a mixed-case email exists.
ALTER TABLE "users" ADD CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email"));
