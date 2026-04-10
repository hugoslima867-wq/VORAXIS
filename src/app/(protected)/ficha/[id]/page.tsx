import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { SyncProvider } from '@/components/layout/SyncProvider';
import { FichaEditorClient } from './FichaEditorClient';

export default async function FichaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return (
    <SyncProvider userId={user.id}>
      <Navbar user={user} />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <FichaEditorClient fichaId={id} userId={user.id} />
      </main>
    </SyncProvider>
  );
}
