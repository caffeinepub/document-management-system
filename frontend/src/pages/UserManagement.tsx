import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Users, Trash2, AlertCircle, Plus, Key, Database, CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useGetAllUserProfiles,
  useAssignRole,
  useDeleteUser,
  useGetBackupHealthStatus,
  useGetBackupHistory,
  useCreateBackupSnapshot,
} from '../hooks/useQueries';
import { useUserRole } from '../hooks/useUserRole';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { UserRole, UserProfile } from '../backend';
import CreateUserModal from '../components/CreateUserModal';
import { Principal } from '@icp-sdk/core/principal';

const PRINCIPAL_REGISTRY_KEY = 'vatapp_principal_registry';

interface UserRow {
  principalText: string;
  profile: UserProfile;
}

function loadRegistry(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PRINCIPAL_REGISTRY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveRegistry(registry: Record<string, string>) {
  localStorage.setItem(PRINCIPAL_REGISTRY_KEY, JSON.stringify(registry));
}

function getRoleBadgeVariant(role: UserRole): 'default' | 'secondary' | 'outline' {
  switch (role) {
    case UserRole.admin: return 'default';
    case UserRole.accountant: return 'secondary';
    default: return 'outline';
  }
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.admin: return 'Admin';
    case UserRole.accountant: return 'Accountant';
    case UserRole.viewer: return 'Viewer';
    default: return String(role);
  }
}

export default function UserManagement() {
  const { isAdmin } = useUserRole();
  const { identity } = useInternetIdentity();
  const currentPrincipal = identity?.getPrincipal().toString() ?? '';

  const { data: profiles = [], isLoading } = useGetAllUserProfiles();
  const assignRoleMutation = useAssignRole();
  const deleteUserMutation = useDeleteUser();

  // Backup
  const { data: backupHealth, isLoading: backupHealthLoading } = useGetBackupHealthStatus();
  const { data: backupHistory, isLoading: backupHistoryLoading } = useGetBackupHistory();
  const createBackup = useCreateBackupSnapshot();

  const [principalRegistry, setPrincipalRegistryState] = useState<Record<string, string>>(loadRegistry);
  const [principalInputs, setPrincipalInputs] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    saveRegistry(principalRegistry);
  }, [principalRegistry]);

  const userRows: UserRow[] = profiles.map((profile) => {
    const principalText = principalRegistry[profile.name] ?? '';
    return { principalText, profile };
  });

  const getPrincipalForRow = (row: UserRow): string => {
    return row.principalText || principalInputs[row.profile.name] || '';
  };

  const handleRoleChange = async (row: UserRow, newRole: UserRole) => {
    const principalText = getPrincipalForRow(row);
    if (!principalText) {
      toast.error('Principal required', {
        description: "Enter the user's principal ID to change their role.",
      });
      return;
    }
    try {
      const principal = Principal.fromText(principalText);
      await assignRoleMutation.mutateAsync({ user: principal, newRole });
      toast.success('Role updated', {
        description: `${row.profile.name}'s role has been updated to ${getRoleLabel(newRole)}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update role';
      toast.error('Failed to update role', { description: msg });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const principalText = getPrincipalForRow(deleteTarget);
    if (!principalText) {
      toast.error('Principal required', {
        description: "Enter the user's principal ID to delete them.",
      });
      setDeleteTarget(null);
      return;
    }
    try {
      const principal = Principal.fromText(principalText);
      await deleteUserMutation.mutateAsync(principal);
      setPrincipalRegistryState((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.profile.name];
        return next;
      });
      toast.success('User deleted', {
        description: `${deleteTarget.profile.name} has been removed.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete user';
      toast.error('Failed to delete user', { description: msg });
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleUserCreated = (principalText: string, name: string) => {
    setPrincipalRegistryState((prev) => ({ ...prev, [name]: principalText }));
    setCreateModalOpen(false);
  };

  const handleManualBackup = async () => {
    try {
      await createBackup.mutateAsync();
      toast.success('Backup snapshot created successfully.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create backup.');
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only administrators can manage users.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Users className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage user accounts and role assignments
            </p>
          </div>
        </div>
        <Button onClick={() => setCreateModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Create User
        </Button>
      </div>

      {/* Backup Health Section */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="w-4 h-4" />
            Backup Health
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {backupHealthLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                {backupHealth?.isHealthy ? (
                  <CheckCircle className="w-6 h-6 text-green-500" />
                ) : (
                  <XCircle className="w-6 h-6 text-destructive" />
                )}
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {backupHealth?.isHealthy ? 'System Healthy' : 'Backup Overdue'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {backupHealth?.lastBackupTime
                      ? `Last backup: ${new Date(backupHealth.lastBackupTime).toLocaleString()}`
                      : 'No backups recorded yet'}
                  </p>
                  {backupHealth?.latest && (
                    <p className="text-xs text-muted-foreground">
                      Type: {backupHealth.latest.type} · Docs: {backupHealth.latest.documentCount}
                    </p>
                  )}
                </div>
              </div>
              <Button
                onClick={handleManualBackup}
                disabled={createBackup.isPending}
                variant="outline"
                size="sm"
              >
                {createBackup.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Manual Backup
              </Button>
            </div>
          )}

          {backupHistoryLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (backupHistory || []).length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No backup history available.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Documents</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(backupHistory || []).map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <Badge variant="outline" className="text-xs capitalize">{b.type}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(b.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm">{b.documentCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          b.status === 'healthy'
                            ? 'bg-green-500/20 text-green-600 border-green-500/30'
                            : b.status === 'warning'
                            ? 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30'
                            : 'bg-destructive/20 text-destructive border-destructive/30'
                        }`}
                      >
                        {b.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Principal registry info */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 text-sm text-muted-foreground">
        <Key className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          User principals are stored locally after creation. For users created before this session,
          enter their principal ID in the field below their name to enable role changes and deletion.
        </span>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Principal ID</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  Loading users…
                </TableCell>
              </TableRow>
            ) : userRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  No users found.{' '}
                  <button
                    className="underline text-primary hover:text-primary/80"
                    onClick={() => setCreateModalOpen(true)}
                  >
                    Create the first user
                  </button>
                </TableCell>
              </TableRow>
            ) : (
              userRows.map((row) => {
                const knownPrincipal = getPrincipalForRow(row);
                const isSelf = knownPrincipal === currentPrincipal && !!currentPrincipal;
                // Check pending state by comparing Principal objects
                const isChangingRole =
                  assignRoleMutation.isPending &&
                  knownPrincipal &&
                  (() => {
                    try {
                      return assignRoleMutation.variables?.user.toString() === knownPrincipal;
                    } catch {
                      return false;
                    }
                  })();
                const isDeleting =
                  deleteUserMutation.isPending &&
                  knownPrincipal &&
                  (() => {
                    try {
                      return deleteUserMutation.variables?.toString() === knownPrincipal;
                    } catch {
                      return false;
                    }
                  })();

                return (
                  <TableRow key={row.profile.name}>
                    <TableCell>
                      <div className="font-medium">{row.profile.name}</div>
                      {isSelf && (
                        <span className="text-xs text-muted-foreground">(you)</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {row.principalText ? (
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono break-all">
                          {row.principalText}
                        </code>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Input
                            placeholder="Enter principal ID…"
                            className="h-7 text-xs font-mono w-64"
                            value={principalInputs[row.profile.name] ?? ''}
                            onChange={(e) =>
                              setPrincipalInputs((prev) => ({
                                ...prev,
                                [row.profile.name]: e.target.value.trim(),
                              }))
                            }
                          />
                          {principalInputs[row.profile.name] && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => {
                                const p = principalInputs[row.profile.name];
                                if (p) {
                                  setPrincipalRegistryState((prev) => ({
                                    ...prev,
                                    [row.profile.name]: p,
                                  }));
                                  setPrincipalInputs((prev) => {
                                    const next = { ...prev };
                                    delete next[row.profile.name];
                                    return next;
                                  });
                                }
                              }}
                            >
                              Save
                            </Button>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={getRoleBadgeVariant(row.profile.role)}>
                          {getRoleLabel(row.profile.role)}
                        </Badge>
                        {!isSelf && (
                          <Select
                            value={row.profile.role}
                            onValueChange={(val) => handleRoleChange(row, val as UserRole)}
                            disabled={!!isChangingRole || !knownPrincipal}
                          >
                            <SelectTrigger className="h-7 w-32 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={UserRole.admin}>Admin</SelectItem>
                              <SelectItem value={UserRole.accountant}>Accountant</SelectItem>
                              <SelectItem value={UserRole.viewer}>Viewer</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {isChangingRole && (
                          <span className="text-xs text-muted-foreground animate-pulse">
                            Updating…
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        disabled={isSelf || !!isDeleting || !knownPrincipal}
                        title={
                          isSelf
                            ? 'Cannot delete yourself'
                            : !knownPrincipal
                            ? 'Enter principal ID first'
                            : 'Delete user'
                        }
                        onClick={() => setDeleteTarget(row)}
                      >
                        {isDeleting ? (
                          <span className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <strong>{deleteTarget?.profile.name}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteConfirm}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create user modal */}
      <CreateUserModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onUserCreated={handleUserCreated}
      />
    </div>
  );
}
