export type PublicUser = {
  id: string;
  username: string;
  fullname: string;
  email: string;
  phone: string | null;
  address: string | null;
  avatar: string | null;
  role: "customer" | "owner";
  whatsappOptIn: boolean;
};

export function parseUser(value: unknown): PublicUser {
  if (!value || typeof value !== "object") throw new Error("Invalid user response");
  const user = value as Record<string, unknown>;
  for (const field of ["id", "username", "fullname", "email"]) {
    if (typeof user[field] !== "string") throw new Error("Invalid user response");
  }
  if (user.phone != null && typeof user.phone !== "string") throw new Error("Invalid user response");
  for (const field of ["address", "avatar"]) {
    if (user[field] !== null && typeof user[field] !== "string") throw new Error("Invalid user response");
  }
  if (user.role !== "customer" && user.role !== "owner") throw new Error("Invalid user role");
  return {
    id: user.id as string, username: user.username as string,
    fullname: user.fullname as string, email: user.email as string,
    phone: user.phone ?? null, address: user.address as string | null,
    avatar: user.avatar as string | null, role: user.role,
    whatsappOptIn: user.whatsappOptIn === true,
  };
}

// Allow only local application paths, including when a login URL is edited manually.
export function signInDestination(value: string | null, fallback = "/account") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return fallback;
  return value;
}

export function newPasswordError(password: string) {
  return Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72
    ? "Use at least 8 characters and no more than 72 UTF-8 bytes." : null;
}
