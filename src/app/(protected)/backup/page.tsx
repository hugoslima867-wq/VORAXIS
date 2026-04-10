import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { SyncProvider } from '@/components/layout/SyncProvider';
import { BackupClient } from './BackupClient';

export default async function BackupPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return (
    <SyncProvider userId={user.id}>
      <Navbar user={user} />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <BackupClient userId={user.id} />
      </main>
    </SyncProvider>
  );
}
