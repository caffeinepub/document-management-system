import { Entity } from '../backend';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Mail, Phone, Globe } from 'lucide-react';

interface EntityTableProps {
  entities: Entity[];
  onEdit: (entity: Entity) => void;
  onDelete: (entity: Entity) => void;
  canEdit: boolean;
}

export default function EntityTable({ entities, onEdit, onDelete, canEdit }: EntityTableProps) {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Country</TableHead>
            {canEdit && <TableHead className="w-20 text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {entities.length === 0 ? (
            <TableRow>
              <TableCell colSpan={canEdit ? 6 : 5} className="text-center py-10 text-muted-foreground">
                No records found
              </TableCell>
            </TableRow>
          ) : (
            entities.map((entity) => (
              <TableRow key={entity.id}>
                <TableCell className="font-medium">{entity.name}</TableCell>
                <TableCell>
                  <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{entity.category || '—'}</span>
                </TableCell>
                <TableCell>
                  {entity.contactEmail ? (
                    <a href={`mailto:${entity.contactEmail}`} className="flex items-center gap-1 text-sm text-accent hover:underline">
                      <Mail className="w-3 h-3" />
                      {entity.contactEmail}
                    </a>
                  ) : '—'}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {entity.contactPhone ? (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {entity.contactPhone}
                    </span>
                  ) : '—'}
                </TableCell>
                <TableCell>
                  {entity.country ? (
                    <span className="flex items-center gap-1 text-sm">
                      <Globe className="w-3 h-3 text-muted-foreground" />
                      {entity.country}
                    </span>
                  ) : '—'}
                </TableCell>
                {canEdit && (
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => onEdit(entity)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-7 h-7 text-destructive hover:text-destructive"
                        onClick={() => onDelete(entity)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
