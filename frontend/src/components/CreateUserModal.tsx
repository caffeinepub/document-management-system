import React, { useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateUser } from '../hooks/useQueries';
import { UserRole } from '../backend';
import { Principal } from '@icp-sdk/core/principal';

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserCreated?: (principalText: string, name: string) => void;
}

export default function CreateUserModal({
  open,
  onOpenChange,
  onUserCreated,
}: CreateUserModalProps) {
  const [fullName, setFullName] = useState('');
  const [principalText, setPrincipalText] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.viewer);
  const [principalError, setPrincipalError] = useState('');

  const createUserMutation = useCreateUser();

  const validatePrincipal = (text: string): boolean => {
    if (!text.trim()) {
      setPrincipalError('Principal ID is required');
      return false;
    }
    try {
      Principal.fromText(text.trim());
      setPrincipalError('');
      return true;
    } catch {
      setPrincipalError('Invalid principal format');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      toast.error('Full name is required');
      return;
    }

    if (!validatePrincipal(principalText)) {
      return;
    }

    try {
      const principal = Principal.fromText(principalText.trim());
      await createUserMutation.mutateAsync({
        principal,
        fullName: fullName.trim(),
        role,
      });

      toast.success('User created', {
        description: `${fullName.trim()} has been added as ${getRoleLabel(role)}.`,
      });

      onUserCreated?.(principalText.trim(), fullName.trim());

      setFullName('');
      setPrincipalText('');
      setRole(UserRole.viewer);
      setPrincipalError('');
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create user';
      toast.error('Failed to create user', { description: msg });
    }
  };

  const handleClose = () => {
    if (!createUserMutation.isPending) {
      setFullName('');
      setPrincipalText('');
      setRole(UserRole.viewer);
      setPrincipalError('');
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>
            Add a new user by providing their Internet Identity principal and assigning a role.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              placeholder="e.g. Jane Smith"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={createUserMutation.isPending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="principal">Internet Identity Principal</Label>
            <Input
              id="principal"
              placeholder="e.g. aaaaa-aa or xxxxx-xxxxx-xxxxx-xxxxx-cai"
              value={principalText}
              onChange={(e) => {
                setPrincipalText(e.target.value);
                if (principalError) setPrincipalError('');
              }}
              onBlur={() => principalText && validatePrincipal(principalText)}
              disabled={createUserMutation.isPending}
              className={principalError ? 'border-destructive' : ''}
            />
            {principalError && (
              <p className="text-xs text-destructive">{principalError}</p>
            )}
            <p className="text-xs text-muted-foreground">
              The user's Internet Identity principal ID.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="role">Role</Label>
            <Select
              value={role}
              onValueChange={(val) => setRole(val as UserRole)}
              disabled={createUserMutation.isPending}
            >
              <SelectTrigger id="role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UserRole.admin}>Admin — Full access</SelectItem>
                <SelectItem value={UserRole.accountant}>Accountant — Can upload &amp; edit</SelectItem>
                <SelectItem value={UserRole.viewer}>Viewer — Read only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createUserMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createUserMutation.isPending}>
              {createUserMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating…
                </>
              ) : (
                'Create User'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.admin: return 'Admin';
    case UserRole.accountant: return 'Accountant';
    case UserRole.viewer: return 'Viewer';
    default: return String(role);
  }
}
