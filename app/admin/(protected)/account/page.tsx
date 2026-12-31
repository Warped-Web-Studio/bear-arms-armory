import { requireAdmin } from "@/lib/admin";
import { PasswordForm } from "@/components/admin/password-form";

export default async function AccountPage() {
  const admin = await requireAdmin();
  return (
    <>
      <h1>Account</h1>
      <p>
        Signed in as <strong>{admin.email}</strong>
      </p>
      <PasswordForm />
    </>
  );
}
