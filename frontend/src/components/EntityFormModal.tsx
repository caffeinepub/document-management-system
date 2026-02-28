import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Entity, EntityType } from '../backend';
import { useAddEntity } from '../hooks/useQueries';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface EntityFormModalProps {
  entity: Entity | null;
  entityType: 'vendor' | 'customer';
  onClose: () => void;
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function EntityFormModal({ entity, entityType, onClose }: EntityFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [country, setCountry] = useState('');

  const addEntity = useAddEntity();

  useEffect(() => {
    if (entity) {
      setName(entity.name);
      setCategory(entity.category);
      setContactEmail(entity.contactEmail);
      setContactPhone(entity.contactPhone);
      setCountry(entity.country);
    }
  }, [entity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const entityTypeValue: EntityType = entityType === 'vendor'
      ? EntityType.vendor
      : EntityType.customer;

    const newEntity: Entity = {
      id: entity?.id ?? generateId(),
      name: name.trim(),
      category: category.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      country: country.trim(),
      entityType: entityTypeValue,
    };

    try {
      await addEntity.mutateAsync(newEntity);
      toast.success(`${entityType === 'vendor' ? 'Vendor' : 'Customer'} ${entity ? 'updated' : 'added'} successfully`);
      onClose();
    } catch (err) {
      toast.error('Failed to save. Please try again.');
    }
  };

  const title = entity
    ? `Edit ${entityType === 'vendor' ? 'Vendor' : 'Customer'}`
    : `Add ${entityType === 'vendor' ? 'Vendor' : 'Customer'}`;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Company or person name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Logistics, IT" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="country">Country</Label>
              <Input id="country" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Germany" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Contact Email</Label>
              <Input id="email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="contact@example.com" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Contact Phone</Label>
              <Input id="phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+49 123 456789" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              type="submit"
              disabled={!name.trim() || addEntity.isPending}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {addEntity.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {entity ? 'Save Changes' : 'Add'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
