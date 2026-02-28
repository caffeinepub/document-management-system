import { RouterProvider, createRouter, createRoute, createRootRoute, Outlet } from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile } from './hooks/useQueries';
import { useQueryClient } from '@tanstack/react-query';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import DocumentManagement from './pages/DocumentManagement';
import Upload from './pages/Upload';
import BulkUpload from './pages/BulkUpload';
import EntityManagement from './pages/EntityManagement';
import Reports from './pages/Reports';
import UserManagement from './pages/UserManagement';
import AuditLog from './pages/AuditLog';
import ProfileSetupModal from './components/ProfileSetupModal';
import { Loader2, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function RootLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

function AppInner() {
  const { identity, login, loginStatus } = useInternetIdentity();
  const qc = useQueryClient();
  const isAuthenticated = !!identity;
  const isLoggingIn = loginStatus === 'logging-in';

  const { data: userProfile, isLoading: profileLoading, isFetched } = useGetCallerUserProfile();

  const showProfileSetup = isAuthenticated && !profileLoading && isFetched && userProfile === null;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-6 p-8 max-w-md w-full">
          <div className="flex items-center gap-3 mb-2">
            <img src="/assets/generated/logo-mark.dim_128x128.png" alt="Logo" className="w-12 h-12" />
            <h1 className="text-3xl font-bold text-foreground">DocFlow</h1>
          </div>
          <p className="text-muted-foreground text-center text-sm">
            Internal Financial Document Management System
          </p>
          <div className="w-full bg-card border border-border rounded-xl p-6 flex flex-col gap-4 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground text-center">Sign In</h2>
            <p className="text-sm text-muted-foreground text-center">
              Use your Internet Identity to access the system.
            </p>
            <Button onClick={login} disabled={isLoggingIn} className="w-full" size="lg">
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            This system is for authorized personnel only.
          </p>
        </div>
      </div>
    );
  }

  if (profileLoading && !isFetched) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      {showProfileSetup && (
        <ProfileSetupModal
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['currentUserProfile'] });
          }}
        />
      )}
      <RouterProvider router={router} />
    </>
  );
}

const rootRoute = createRootRoute({ component: RootLayout });

const dashboardRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Dashboard });
const documentsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/documents', component: DocumentManagement });
const uploadRoute = createRoute({ getParentRoute: () => rootRoute, path: '/upload', component: Upload });
const bulkUploadRoute = createRoute({ getParentRoute: () => rootRoute, path: '/bulk-upload', component: BulkUpload });
const entitiesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/entities', component: EntityManagement });
const reportsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reports', component: Reports });
const userManagementRoute = createRoute({ getParentRoute: () => rootRoute, path: '/user-management', component: UserManagement });
const auditLogRoute = createRoute({ getParentRoute: () => rootRoute, path: '/audit-log', component: AuditLog });

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  documentsRoute,
  uploadRoute,
  bulkUploadRoute,
  entitiesRoute,
  reportsRoute,
  userManagementRoute,
  auditLogRoute,
]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <QueryClientProvider client={queryClient}>
        <AppInner />
        <Toaster richColors position="top-right" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
