import { useState } from 'react';
import { useUserRole } from '../hooks/useUserRole';
import { useGetAuditLogs, useExportAuditLogs, AuditLogEntry } from '../hooks/useQueries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ClipboardList,
  Download,
  AlertTriangle,
  Upload,
  Edit,
  Trash2,
  Eye,
  Filter,
} from 'lucide-react';

const actionColors: Record<string, string> = {
  upload: 'bg-success/20 text-success border-success/30',
  edit: 'bg-primary/20 text-primary border-primary/30',
  delete: 'bg-destructive/20 text-destructive border-destructive/30',
  download: 'bg-muted text-muted-foreground',
};

const actionIcons: Record<string, React.ReactNode> = {
  upload: <Upload className="w-3 h-3" />,
  edit: <Edit className="w-3 h-3" />,
  delete: <Trash2 className="w-3 h-3" />,
  download: <Eye className="w-3 h-3" />,
};

export default function AuditLog() {
  const { isAdmin, isLoading: roleLoading } = useUserRole();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const filters = {
    startDate: startDate ? new Date(startDate).getTime() : undefined,
    endDate: endDate ? new Date(endDate + 'T23:59:59').getTime() : undefined,
    actor: actorFilter || undefined,
    action: actionFilter !== 'all' ? actionFilter : undefined,
  };

  const { data: logs, isLoading } = useGetAuditLogs(filters);
  const exportMutation = useExportAuditLogs();

  const handleExport = async () => {
    if (!logs) return;
    const csv = await exportMutation.mutateAsync(logs);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (roleLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            Access denied. Only administrators can view the audit log.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ClipboardList className="w-6 h-6" />
            Audit Log
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track all document actions performed in the system.
          </p>
        </div>
        <Button
          onClick={handleExport}
          disabled={exportMutation.isPending || !logs?.length}
          variant="outline"
        >
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Actor</Label>
              <Input
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
                placeholder="Name or principal..."
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Action Type</Label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="upload">Upload</SelectItem>
                  <SelectItem value="edit">Edit</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                  <SelectItem value="download">Download</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Log Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !logs?.length ? (
            <div className="p-12 text-center text-muted-foreground">
              <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No audit log entries found.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Document ID</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Principal</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((entry: AuditLogEntry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs flex items-center gap-1 w-fit ${
                          actionColors[entry.action] || ''
                        }`}
                      >
                        {actionIcons[entry.action]}
                        {entry.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {entry.documentId.slice(0, 16)}...
                    </TableCell>
                    <TableCell className="text-sm font-medium">{entry.actorName}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {entry.actorPrincipal
                        ? entry.actorPrincipal.slice(0, 12) + '...'
                        : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(entry.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                      {entry.details || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        Showing {logs?.length || 0} entries
      </p>
    </div>
  );
}
