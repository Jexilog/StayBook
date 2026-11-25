export const Role = {
  Customer: 'Customer',
  Staff: 'Staff',
  Admin: 'Admin',
} as const;

export interface AuthUser {
  userId: number;
  email: string;
  role: string;
}

// Admins can do everything staff can.
export const isStaff = (role: string) =>
  role === Role.Staff || role === Role.Admin;
