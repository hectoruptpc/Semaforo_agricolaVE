import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getAdminFullData } from '@/lib/queries';
import AdminDashboard from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'SUPER_ADMIN') {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white border border-[#DCECE1] rounded-2xl p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-extrabold text-emerald-950">
          Acceso Exclusivo para Superadmin
        </h1>
        <p className="text-sm text-slate-600">
          Inicia sesión con las credenciales institucionales (<code>CIENCIA_TECNOLOGIA</code>) o usando el botón <strong>Panel Superadmin CYT</strong> en la página de ingreso.
        </p>
        <Link
          href="/login"
          className="btn-lighting inline-block px-5 py-2.5 rounded-xl text-sm font-bold"
        >
          Ir a Iniciar Sesión
        </Link>
      </div>
    );
  }

  const data = await getAdminFullData();
  return <AdminDashboard data={data} />;
}
