export const Role = {
  Customer: 'Customer',
  Staff: 'Staff',
  Admin: 'Admin',
} as const;

export type RoleName = (typeof Role)[keyof typeof Role];

// Every valid role, used to validate role assignments.
export const ALL_ROLES: RoleName[] = Object.values(Role);

export interface AuthUser {
  userId: number;
  email: string;
  role: string;
}

// Admins can do everything staff can.
export const isStaff = (role: string) =>
  role === Role.Staff || role === Role.Admin;
