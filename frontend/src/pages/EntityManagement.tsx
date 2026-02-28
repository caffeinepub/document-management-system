import { useState } from 'react';
import RoleGuard from '../components/RoleGuard';
import EntityTable from '../components/EntityTable';
import EntityFormModal from '../components/EntityFormModal';
import { useAllVendors, useAllCustomers, useDeleteEntity } from '../hooks/useQueries';
import { useUserRole } from '../hooks/useUserRole';
import { Entity, EntityType } from '../backend';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Building2, Users } from 'lucide-react';
import { toast } from 'sonner';

function EntityTab({
  entityType,
  entities,
  isLoading,
  canEdit,
}: {
  entityType: 'vendor' | 'customer';
  entities: Entity[];
  isLoading: boolean;
  canEdit: boolean;
}) {
  const [editEntity, setEditEntity] = useState<Entity | null | undefined>(undefined);
  const [deleteEntity, setDeleteEntity] = useState<Entity | null>(null);
  const deleteEntityMutation = useDeleteEntity();

  const handleDelete = async () => {
    if (!deleteEntity) return;
    try {
      await deleteEntityMutation.mutateAsync({
        id: deleteEntity.id,
        entityType: entityType === 'vendor' ? EntityType.vendor : EntityType.customer,
      });
      toast.success(`${entityType === 'vendor' ? 'Vendor' : 'Customer'} deleted`);
      setDeleteEntity(null);
    } catch {
      toast.error('Failed to delete. Please try again.');
    }
  };

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex justify-end">
          <Button
            onClick={() => setEditEntity(null)}
            className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2"
            size="sm"
          >
            <Plus className="w-4 h-4" />
            Add {entityType === 'vendor' ? 'Vendor' : 'Customer'}
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded" />)}
        </div>
      ) : (
        <EntityTable
          entities={entities}
          onEdit={(e) => setEditEntity(e)}
          onDelete={setDeleteEntity}
          canEdit={canEdit}
        />
      )}

      {/* Add/Edit modal — editEntity === undefined means closed, null means add new, Entity means edit */}
      {editEntity !== undefined && (
        <EntityFormModal
          entity={editEntity}
          entityType={entityType}
          onClose={() => setEditEntity(undefined)}
        />
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteEntity} onOpenChange={(open) => !open && setDeleteEntity(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {entityType === 'vendor' ? 'Vendor' : 'Customer'}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteEntity?.name}</strong>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EntityManagementContent() {
  const { data: vendors = [], isLoading: vendorsLoading } = useAllVendors();
  const { data: customers = [], isLoading: customersLoading } = useAllCustomers();
  const { canEdit } = useUserRole();

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="page-title">Entities</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage vendors and customers</p>
      </div>

      <Tabs defaultValue="vendors">
        <TabsList className="mb-4">
          <TabsTrigger value="vendors" className="gap-2">
            <Building2 className="w-4 h-4" />
            Vendors ({vendors.length})
          </TabsTrigger>
          <TabsTrigger value="customers" className="gap-2">
            <Users className="w-4 h-4" />
            Customers ({customers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vendors">
          <EntityTab
            entityType="vendor"
            entities={vendors}
            isLoading={vendorsLoading}
            canEdit={canEdit}
          />
        </TabsContent>

        <TabsContent value="customers">
          <EntityTab
            entityType="customer"
            entities={customers}
            isLoading={customersLoading}
            canEdit={canEdit}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function EntityManagement() {
  return (
    <RoleGuard
      allowedRoles={['admin', 'accountant', 'viewer']}
      message="Please sign in to view entities."
    >
      <EntityManagementContent />
    </RoleGuard>
  );
}
