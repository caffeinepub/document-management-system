import { useQuery } from '@tanstack/react-query';
import { useActor } from './useActor';
import { UserRole, UserRole__1 } from '../backend';

export interface UserRoleInfo {
  systemRole: UserRole__1 | null;
  appRole: UserRole | null;
  isAdmin: boolean;
  isAccountant: boolean;
  isViewer: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canUpload: boolean;
  canOverride: boolean;
  canRestore: boolean;
  canManageUsers: boolean;
  canViewAuditLog: boolean;
  canViewBackup: boolean;
  isLoading: boolean;
}

export function useUserRole(): UserRoleInfo {
  const { actor, isFetching } = useActor();

  const systemRoleQuery = useQuery<UserRole__1>({
    queryKey: ['callerSystemRole'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
    retry: false,
  });

  const profileQuery = useQuery({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
    retry: false,
  });

  const systemRole = systemRoleQuery.data ?? null;
  const appRole = profileQuery.data?.role ?? null;

  const isAdmin =
    systemRole === UserRole__1.admin ||
    appRole === UserRole.admin;

  const isAccountant = !isAdmin && appRole === UserRole.accountant;
  const isViewer = !isAdmin && !isAccountant;

  const canEdit = isAdmin || isAccountant;
  const canDelete = isAdmin;
  const canUpload = isAdmin || isAccountant;
  const canOverride = isAdmin;
  const canRestore = isAdmin;
  const canManageUsers = isAdmin;
  const canViewAuditLog = isAdmin;
  const canViewBackup = isAdmin;

  const isLoading = isFetching || systemRoleQuery.isLoading || profileQuery.isLoading;

  return {
    systemRole,
    appRole,
    isAdmin,
    isAccountant,
    isViewer,
    canEdit,
    canDelete,
    canUpload,
    canOverride,
    canRestore,
    canManageUsers,
    canViewAuditLog,
    canViewBackup,
    isLoading,
  };
}
