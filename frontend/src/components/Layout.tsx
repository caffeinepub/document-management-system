import { Link, useLocation } from '@tanstack/react-router';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useQueryClient } from '@tanstack/react-query';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { useUserRole } from '../hooks/useUserRole';
import {
  LayoutDashboard,
  FileText,
  Upload,
  Users,
  BarChart3,
  Building2,
  LogOut,
  Shield,
  ClipboardList,
  Database,
  Layers,
  Heart,
} from 'lucide-react';
import { UserRole } from '../backend';

interface LayoutProps {
  children: React.ReactNode;
}

const roleBadgeMap: Record<string, { label: string; className: string }> = {
  admin: { label: 'Admin', className: 'bg-destructive/20 text-destructive' },
  accountant: { label: 'Accountant', className: 'bg-primary/20 text-primary' },
  viewer: { label: 'Viewer', className: 'bg-muted text-muted-foreground' },
};

export default function Layout({ children }: LayoutProps) {
  const { identity, clear } = useInternetIdentity();
  const queryClient = useQueryClient();
  const { data: userProfile } = useGetCallerUserProfile();
  const { isAdmin, isAccountant, canUpload } = useUserRole();
  const location = useLocation();

  const handleLogout = async () => {
    await clear();
    queryClient.clear();
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navLinkClass = (path: string) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive(path)
        ? 'bg-primary text-primary-foreground'
        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
    }`;

  const appRole = userProfile?.role;
  const roleInfo = appRole ? roleBadgeMap[appRole] : roleBadgeMap['viewer'];

  const appId = encodeURIComponent(
    typeof window !== 'undefined' ? window.location.hostname : 'docflow-app'
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-sidebar flex flex-col border-r border-sidebar-border">
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border">
          <img
            src="/assets/generated/logo-mark.dim_128x128.png"
            alt="DocFlow"
            className="w-8 h-8 rounded-lg"
          />
          <div>
            <h1 className="text-base font-bold text-sidebar-foreground">DocFlow</h1>
            <p className="text-xs text-sidebar-foreground/50">Mark 2</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {/* Main section */}
          <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mb-2">
            Main
          </p>
          <Link to="/" className={navLinkClass('/')}>
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <Link to="/documents" className={navLinkClass('/documents')}>
            <FileText className="w-4 h-4" />
            Documents
          </Link>

          {/* Upload section - accountant and admin only */}
          {canUpload && (
            <>
              <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mt-4 mb-2">
                Upload
              </p>
              <Link to="/upload" className={navLinkClass('/upload')}>
                <Upload className="w-4 h-4" />
                Upload Document
              </Link>
              <Link to="/bulk-upload" className={navLinkClass('/bulk-upload')}>
                <Layers className="w-4 h-4" />
                Bulk Upload
              </Link>
            </>
          )}

          {/* Management section */}
          <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mt-4 mb-2">
            Management
          </p>
          <Link to="/entities" className={navLinkClass('/entities')}>
            <Building2 className="w-4 h-4" />
            Entities
          </Link>
          <Link to="/reports" className={navLinkClass('/reports')}>
            <BarChart3 className="w-4 h-4" />
            Reports
          </Link>

          {/* Admin section */}
          {isAdmin && (
            <>
              <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 mt-4 mb-2">
                Admin
              </p>
              <Link to="/user-management" className={navLinkClass('/user-management')}>
                <Users className="w-4 h-4" />
                User Management
              </Link>
              <Link to="/audit-log" className={navLinkClass('/audit-log')}>
                <ClipboardList className="w-4 h-4" />
                Audit Log
              </Link>
            </>
          )}
        </nav>

        {/* User profile */}
        <div className="px-3 py-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent/50">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-primary">
                {userProfile?.name?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {userProfile?.name || 'User'}
              </p>
              <span
                className={`text-xs px-1.5 py-0.5 rounded font-medium ${roleInfo.className}`}
              >
                {roleInfo.label}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-sidebar-border">
          <p className="text-xs text-sidebar-foreground/30 text-center">
            Built with{' '}
            <Heart className="w-3 h-3 inline text-destructive" />{' '}
            using{' '}
            <a
              href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${appId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-sidebar-foreground/60 transition-colors"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-background">
        {children}
      </main>
    </div>
  );
}
