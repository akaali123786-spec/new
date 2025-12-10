import { getCurrentUser } from "@/features/auth/queries/get-current-user";

export async function UserWelcome() {
  const user = await getCurrentUser();

  if (!user) return null;

  const displayName = user.firstName && user.lastName 
    ? `${user.firstName} ${user.lastName}`
    : user.email || "User";

  return (
    <div className="mb-3">
      <h1 className="text-3xl font-bold text-foreground">Welcome back, {displayName}!</h1>
      <p className="text-muted-foreground">Here is what's happening at school today.</p>
    </div>
  );
}

