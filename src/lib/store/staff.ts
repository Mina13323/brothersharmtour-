/**
 * Staff accounts — limited CMS logins for content people.
 *
 * Kept in their own top-level `staff` collection (not inside `settings`) so a
 * Supabase settings sync can never overwrite or drop them. Passwords are
 * scrypt-hashed with the same helper the admin account uses.
 */

import "server-only";

import { randomUUID } from "node:crypto";

import { hashPassword, verifyPassword } from "@/lib/auth-crypto";
import { loadDb, updateDb } from "./db";
import type { StaffPermission, StaffUser } from "./types";

export const STAFF_PERMISSIONS: StaffPermission[] = ["blog", "seo"];

export function allStaff(): StaffUser[] {
  return (loadDb().staff ?? []).slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function staffByEmail(email: string): StaffUser | undefined {
  const e = email.trim().toLowerCase();
  return (loadDb().staff ?? []).find((u) => u.email.toLowerCase() === e);
}

export function cleanPermissions(input: unknown): StaffPermission[] {
  if (!Array.isArray(input)) return [];
  return STAFF_PERMISSIONS.filter((p) => input.includes(p));
}

export function createStaff(input: {
  email: string;
  name: string;
  password: string;
  permissions: StaffPermission[];
}): StaffUser {
  return updateDb((db) => {
    const user: StaffUser = {
      id: randomUUID(),
      email: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      permissions: input.permissions,
      passwordHash: hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };
    db.staff = [...(db.staff ?? []), user];
    return user;
  });
}

export function updateStaff(
  id: string,
  patch: { name?: string; permissions?: StaffPermission[]; password?: string },
): StaffUser | null {
  return updateDb((db) => {
    const user = (db.staff ?? []).find((u) => u.id === id);
    if (!user) return null;
    if (patch.name !== undefined) user.name = patch.name.trim();
    if (patch.permissions !== undefined) user.permissions = patch.permissions;
    if (patch.password) user.passwordHash = hashPassword(patch.password);
    return user;
  });
}

export function deleteStaff(id: string): boolean {
  return updateDb((db) => {
    const before = (db.staff ?? []).length;
    db.staff = (db.staff ?? []).filter((u) => u.id !== id);
    return db.staff.length < before;
  });
}

export function checkStaffCredentials(email: string, password: string): boolean {
  const user = staffByEmail(email);
  return Boolean(user && verifyPassword(password, user.passwordHash));
}
