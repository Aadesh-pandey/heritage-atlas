import { requireAdmin } from "@/lib/admin";
import { setRole } from "../actions";

type U = { id: string; email: string; display_name: string | null; role: "user" | "admin"; created_at: string };

export default async function Users({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const { supabase, user } = await requireAdmin();
  const { data, error: rpcError } = await supabase.rpc("admin_list_users");
  const users = (data ?? []) as U[];

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl">Users</h1>
      {saved && <p className="rounded-lg bg-green-100 p-2 text-sm">Role updated.</p>}
      {error && <p className="rounded-lg bg-red-100 p-2 text-sm">{error}</p>}
      {rpcError && (
        <p className="rounded-lg bg-red-100 p-2 text-sm">
          Could not load users: {rpcError.message}. Did you run supabase/phase5.sql in the Supabase SQL Editor?
        </p>
      )}
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3">
            <div>
              <p className="text-sm font-medium">{u.display_name ?? u.email}{u.id === user.id && " (you)"}</p>
              <p className="text-xs opacity-70">{u.email} · joined {new Date(u.created_at).toLocaleDateString("en-IN")}</p>
            </div>
            <form action={setRole} className="flex gap-2">
              <input type="hidden" name="target" value={u.id} />
              <select name="role" defaultValue={u.role} className="rounded-lg border border-[#C9A24B]/40 bg-white px-2 py-1 text-sm">
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
              <button className="rounded-md bg-[#0B1F3A] px-3 py-1 text-sm text-[#F3EBDD]">Save</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
