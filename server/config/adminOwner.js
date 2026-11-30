// The deployment may override this with ADMIN_EMAIL. Keep the owner's sign-in
// email as a fallback so admin access remains available if that setting is absent.
const DEFAULT_OWNER_EMAIL = "fauziakhan7266@gmail.com";

export function getOwnerAdminEmail() {
  return (process.env.ADMIN_EMAIL || DEFAULT_OWNER_EMAIL).trim().toLowerCase();
}
