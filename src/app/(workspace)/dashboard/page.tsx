import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/components/logout-button";

export const instant = false;

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Papertrail Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Welcome back, {user.name}
            </p>
          </div>

          <LogoutButton />
        </div>

        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-8">
          <h2 className="text-lg font-semibold">Your workspace is ready.</h2>
          <p className="mt-2 text-sm text-slate-500">
            Authentication is working. Document management will be added in the
            next milestone.
          </p>
        </div>
      </div>
    </main>
  );
}
