import { ReactNode } from 'react';
import { useUserRole } from '../hooks/useUserRole';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import AccessDeniedScreen from './AccessDeniedScreen';
import { Loader2 } from 'lucide-react';

interface RoleGuardProps {
  children: ReactNode;
  /** Use 'admin', 'accountant', or 'viewer' to match the app-level UserRole */
  allowedRoles: ('admin' | 'accountant' | 'viewer')[];
  message?: string;
}

export default function RoleGuard({ children, allowedRoles, message }: RoleGuardProps) {
  const { identity } = useInternetIdentity();
  const { isAdmin, isAccountant, isViewer, isLoading } = useUserRole();

  if (!identity) {
    return <AccessDeniedScreen message="Please sign in to access this page." />;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  const currentRole = isAdmin ? 'admin' : isAccountant ? 'accountant' : 'viewer';

  if (!allowedRoles.includes(currentRole)) {
    return <AccessDeniedScreen message={message} />;
  }

  return <>{children}</>;
}
