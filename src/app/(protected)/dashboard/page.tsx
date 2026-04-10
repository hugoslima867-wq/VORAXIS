import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { SyncProvider } from '@/components/layout/SyncProvider';
import { DashboardClient } from './DashboardClient';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return (
    <SyncProvider userId={user.id}>
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto px-4 py-6">
        <DashboardClient userId={user.id} />
      </main>
    </SyncProvider>
  );
}
