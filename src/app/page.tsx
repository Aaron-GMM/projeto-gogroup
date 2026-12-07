import { loadDashboardData } from '@/lib/dados';
import Dashboard from './dashboard';

export default function Page() {
  return <Dashboard initialData={loadDashboardData()} />;
}
