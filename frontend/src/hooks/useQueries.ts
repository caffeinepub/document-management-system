import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import {
  DocumentMetadata,
  DocumentFilter,
  Entity,
  EntityType,
  UserProfile,
  UserRole,
  DocumentType,
  PaymentStatus,
  DocumentStatus,
  Currency,
} from '../backend';
import type { Principal } from '@icp-sdk/core/principal';

// ── User Profile ──────────────────────────────────────────────────────────────

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error('Actor not available');
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

export function useGetAllUserProfiles() {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile[]>({
    queryKey: ['allUserProfiles'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUserProfiles();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      principal,
      fullName,
      role,
    }: {
      principal: Principal;
      fullName: string;
      role: UserRole;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createUser(principal, fullName, role);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUserProfiles'] });
    },
  });
}

export function useAssignRole() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      user,
      newRole,
    }: {
      user: Principal;
      newRole: UserRole;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.assignRole(user, newRole);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUserProfiles'] });
    },
  });
}

export function useDeleteUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteUserProfile(user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUserProfiles'] });
    },
  });
}

// Alias for backward compatibility
export const useUpdateUserRole = useAssignRole;
export const useDeleteUserProfile = useDeleteUser;

// ── Entities ──────────────────────────────────────────────────────────────────

export function useGetAllVendors() {
  const { actor, isFetching } = useActor();

  return useQuery<Entity[]>({
    queryKey: ['vendors'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllVendors();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllCustomers() {
  const { actor, isFetching } = useActor();

  return useQuery<Entity[]>({
    queryKey: ['customers'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllCustomers();
    },
    enabled: !!actor && !isFetching,
  });
}

// Backward-compatible aliases
export const useAllVendors = useGetAllVendors;
export const useAllCustomers = useGetAllCustomers;

export function useAddEntity() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (entity: Entity) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addEntity(entity);
    },
    onSuccess: (_data, variables) => {
      if (variables.entityType === EntityType.vendor) {
        queryClient.invalidateQueries({ queryKey: ['vendors'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['customers'] });
      }
    },
  });
}

export function useDeleteEntity() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, entityType }: { id: string; entityType: EntityType }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteEntity(id, entityType);
    },
    onSuccess: (_data, variables) => {
      if (variables.entityType === EntityType.vendor) {
        queryClient.invalidateQueries({ queryKey: ['vendors'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['customers'] });
      }
    },
  });
}

// ── Documents ─────────────────────────────────────────────────────────────────

export function useAllDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery<DocumentMetadata[]>({
    queryKey: ['documents'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.filterDocuments({});
    },
    enabled: !!actor && !isFetching,
  });
}

export function useFilterDocuments(filter: DocumentFilter) {
  const { actor, isFetching } = useActor();

  return useQuery<DocumentMetadata[]>({
    queryKey: ['documents', 'filtered', filter],
    queryFn: async () => {
      if (!actor) return [];
      return actor.filterDocuments(filter);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetDocumentsPaginated(
  filter: DocumentFilter,
  page: number,
  pageSize: number
) {
  const { actor, isFetching } = useActor();

  return useQuery<{ documents: DocumentMetadata[]; total: number; totalPages: number }>({
    queryKey: ['documents', 'paginated', filter, page, pageSize],
    queryFn: async () => {
      if (!actor) return { documents: [], total: 0, totalPages: 0 };
      const allDocs = await actor.filterDocuments(filter);
      const total = allDocs.length;
      const totalPages = Math.ceil(total / pageSize);
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const documents = allDocs.slice(start, end);
      return { documents, total, totalPages };
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (doc: DocumentMetadata) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addDocument(doc);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

export function useUpdateDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, doc }: { id: string; doc: DocumentMetadata }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateDocument(id, doc);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

export function useDeleteDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteDocument(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

// ── Reports ───────────────────────────────────────────────────────────────────

export function useMonthlyReport(year: number, month: number) {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['monthlyReport', year, month],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getMonthlyReport(BigInt(year), BigInt(month));
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Dashboard KPIs (client-side computed) ─────────────────────────────────────

export interface DashboardKPIs {
  monthlyRevenue: number;
  monthlyExpenses: number;
  vatPayable: number;
  overdueCount: number;
  overdueTotal: number;
  top5Vendors: { vendorId: string; total: number }[];
  expenseByCategory: { category: string; total: number }[];
}

export function useGetDashboardKPIs(year: number, month: number) {
  const { actor, isFetching } = useActor();

  return useQuery<DashboardKPIs>({
    queryKey: ['dashboardKPIs', year, month],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');

      const allDocs = await actor.filterDocuments({});
      const now = Date.now() * 1_000_000; // nanoseconds

      // Filter docs for the given month/year
      const startOfMonth = new Date(year, month - 1, 1).getTime() * 1_000_000;
      const endOfMonth = new Date(year, month, 0, 23, 59, 59).getTime() * 1_000_000;

      const monthDocs = allDocs.filter(
        (d) => Number(d.issueDate) >= startOfMonth && Number(d.issueDate) <= endOfMonth
      );

      const monthlyRevenue = monthDocs
        .filter((d) => d.docType === DocumentType.customerInvoice)
        .reduce((sum, d) => sum + d.totalAmount, 0);

      const monthlyExpenses = monthDocs
        .filter((d) => d.docType === DocumentType.vendorInvoice || d.docType === DocumentType.receipt)
        .reduce((sum, d) => sum + d.totalAmount, 0);

      const vatCollected = monthDocs
        .filter((d) => d.docType === DocumentType.customerInvoice)
        .reduce((sum, d) => sum + d.vatAmount, 0);

      const vatPaid = monthDocs
        .filter((d) => d.docType === DocumentType.vendorInvoice)
        .reduce((sum, d) => sum + d.vatAmount, 0);

      const vatPayable = vatCollected - vatPaid;

      const overdueDocs = allDocs.filter(
        (d) =>
          d.paymentStatus === PaymentStatus.unpaid &&
          Number(d.dueDate) < now
      );
      const overdueCount = overdueDocs.length;
      const overdueTotal = overdueDocs.reduce((sum, d) => sum + d.totalAmount, 0);

      // Top 5 vendors by spending (vendor invoices)
      const vendorSpend: Record<string, number> = {};
      allDocs
        .filter((d) => d.docType === DocumentType.vendorInvoice)
        .forEach((d) => {
          vendorSpend[d.vendorCustomerId] = (vendorSpend[d.vendorCustomerId] || 0) + d.totalAmount;
        });
      const top5Vendors = Object.entries(vendorSpend)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([vendorId, total]) => ({ vendorId, total }));

      // Expense by category
      const catSpend: Record<string, number> = {};
      allDocs
        .filter((d) => d.docType === DocumentType.vendorInvoice || d.docType === DocumentType.receipt)
        .forEach((d) => {
          const cat = d.vendorCategory || 'Uncategorized';
          catSpend[cat] = (catSpend[cat] || 0) + d.totalAmount;
        });
      const expenseByCategory = Object.entries(catSpend).map(([category, total]) => ({
        category,
        total,
      }));

      return {
        monthlyRevenue,
        monthlyExpenses,
        vatPayable,
        overdueCount,
        overdueTotal,
        top5Vendors,
        expenseByCategory,
      };
    },
    enabled: !!actor && !isFetching,
  });
}

export interface MonthlyTrend {
  month: string;
  revenue: number;
  expenses: number;
}

export function useGetMonthlyTrends(year: number, currentMonth: number) {
  const { actor, isFetching } = useActor();

  return useQuery<MonthlyTrend[]>({
    queryKey: ['monthlyTrends', year, currentMonth],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      const allDocs = await actor.filterDocuments({});

      const months: MonthlyTrend[] = [];
      for (let i = 5; i >= 0; i--) {
        let m = currentMonth - i;
        let y = year;
        if (m <= 0) {
          m += 12;
          y -= 1;
        }
        const startOfMonth = new Date(y, m - 1, 1).getTime() * 1_000_000;
        const endOfMonth = new Date(y, m, 0, 23, 59, 59).getTime() * 1_000_000;

        const monthDocs = allDocs.filter(
          (d) => Number(d.issueDate) >= startOfMonth && Number(d.issueDate) <= endOfMonth
        );

        const revenue = monthDocs
          .filter((d) => d.docType === DocumentType.customerInvoice)
          .reduce((sum, d) => sum + d.totalAmount, 0);

        const expenses = monthDocs
          .filter((d) => d.docType === DocumentType.vendorInvoice || d.docType === DocumentType.receipt)
          .reduce((sum, d) => sum + d.totalAmount, 0);

        const monthName = new Date(y, m - 1, 1).toLocaleString('default', { month: 'short' });
        months.push({ month: `${monthName} ${y}`, revenue, expenses });
      }
      return months;
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Cash Flow Forecast ────────────────────────────────────────────────────────

export interface CashFlowWindow {
  days: number;
  inflow: number;
  outflow: number;
  net: number;
}

export function useGetCashFlowForecast() {
  const { actor, isFetching } = useActor();

  return useQuery<CashFlowWindow[]>({
    queryKey: ['cashFlowForecast'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      const allDocs = await actor.filterDocuments({});
      const now = Date.now();

      const windows = [30, 60, 90];
      return windows.map((days) => {
        const cutoff = (now + days * 24 * 60 * 60 * 1000) * 1_000_000;
        const nowNs = now * 1_000_000;

        const inflow = allDocs
          .filter(
            (d) =>
              d.docType === DocumentType.customerInvoice &&
              d.paymentStatus === PaymentStatus.unpaid &&
              Number(d.dueDate) >= nowNs &&
              Number(d.dueDate) <= cutoff
          )
          .reduce((sum, d) => sum + d.totalAmount, 0);

        const outflow = allDocs
          .filter(
            (d) =>
              (d.docType === DocumentType.vendorInvoice || d.docType === DocumentType.receipt) &&
              d.paymentStatus === PaymentStatus.unpaid &&
              Number(d.dueDate) >= nowNs &&
              Number(d.dueDate) <= cutoff
          )
          .reduce((sum, d) => sum + d.totalAmount, 0);

        return { days, inflow, outflow, net: inflow - outflow };
      });
    },
    enabled: !!actor && !isFetching,
  });
}

// ── Vendor Insights ───────────────────────────────────────────────────────────

export interface VendorInsights {
  suggestedCategory: string;
  suggestedVatRate: number;
  averageInvoiceTotal: number;
  invoiceCount: number;
  hasEnoughData: boolean;
  unusualAmountThreshold: number;
}

export function useGetVendorInsights(vendorId: string | null) {
  const { actor, isFetching } = useActor();

  return useQuery<VendorInsights | null>({
    queryKey: ['vendorInsights', vendorId],
    queryFn: async () => {
      if (!actor || !vendorId) return null;
      const allDocs = await actor.filterDocuments({ vendorCustomerId: vendorId });
      const vendorDocs = allDocs.filter(
        (d) => d.docType === DocumentType.vendorInvoice || d.docType === DocumentType.receipt
      );

      if (vendorDocs.length < 5) {
        return {
          suggestedCategory: '',
          suggestedVatRate: 0,
          averageInvoiceTotal: 0,
          invoiceCount: vendorDocs.length,
          hasEnoughData: false,
          unusualAmountThreshold: 0,
        };
      }

      // Most common category
      const catCount: Record<string, number> = {};
      vendorDocs.forEach((d) => {
        catCount[d.vendorCategory] = (catCount[d.vendorCategory] || 0) + 1;
      });
      const suggestedCategory = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '';

      // Average VAT rate
      const avgVatRate =
        vendorDocs.reduce((sum, d) => {
          const rate = d.netAmount > 0 ? (d.vatAmount / d.netAmount) * 100 : 0;
          return sum + rate;
        }, 0) / vendorDocs.length;

      const averageInvoiceTotal =
        vendorDocs.reduce((sum, d) => sum + d.totalAmount, 0) / vendorDocs.length;

      return {
        suggestedCategory,
        suggestedVatRate: Math.round(avgVatRate),
        averageInvoiceTotal,
        invoiceCount: vendorDocs.length,
        hasEnoughData: true,
        unusualAmountThreshold: averageInvoiceTotal * 3,
      };
    },
    enabled: !!actor && !isFetching && !!vendorId,
  });
}

// ── Duplicate Detection ───────────────────────────────────────────────────────

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  conflictingDocId: string | null;
}

export function useCheckDuplicate() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({
      vendorId,
      invoiceNumber,
      totalAmount,
      excludeDocId,
    }: {
      vendorId: string;
      invoiceNumber: string;
      totalAmount: number;
      excludeDocId?: string;
    }): Promise<DuplicateCheckResult> => {
      if (!actor) throw new Error('Actor not available');
      const docs = await actor.filterDocuments({ vendorCustomerId: vendorId });
      const match = docs.find(
        (d) =>
          d.invoiceNumber === invoiceNumber &&
          Math.abs(d.totalAmount - totalAmount) < 0.01 &&
          d.id !== excludeDocId
      );
      return {
        isDuplicate: !!match,
        conflictingDocId: match?.id ?? null,
      };
    },
  });
}

// ── Audit Log (client-side localStorage simulation) ───────────────────────────

export interface AuditLogEntry {
  id: string;
  action: 'upload' | 'edit' | 'delete' | 'download';
  documentId: string;
  actorName: string;
  actorPrincipal: string;
  timestamp: number;
  details?: string;
}

const AUDIT_LOG_KEY = 'audit_log_entries';

function getStoredAuditLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id'>) {
  const logs = getStoredAuditLogs();
  const newEntry: AuditLogEntry = { ...entry, id: `${Date.now()}-${Math.random()}` };
  logs.unshift(newEntry);
  // Keep last 10000 entries
  const trimmed = logs.slice(0, 10000);
  localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(trimmed));
}

export function useGetAuditLogs(filters?: {
  startDate?: number;
  endDate?: number;
  actor?: string;
  action?: string;
}) {
  return useQuery<AuditLogEntry[]>({
    queryKey: ['auditLogs', filters],
    queryFn: async () => {
      let logs = getStoredAuditLogs();
      if (filters?.startDate) {
        logs = logs.filter((l) => l.timestamp >= filters.startDate!);
      }
      if (filters?.endDate) {
        logs = logs.filter((l) => l.timestamp <= filters.endDate!);
      }
      if (filters?.actor) {
        logs = logs.filter(
          (l) =>
            l.actorName.toLowerCase().includes(filters.actor!.toLowerCase()) ||
            l.actorPrincipal.toLowerCase().includes(filters.actor!.toLowerCase())
        );
      }
      if (filters?.action && filters.action !== 'all') {
        logs = logs.filter((l) => l.action === filters.action);
      }
      return logs;
    },
  });
}

export function useExportAuditLogs() {
  return useMutation({
    mutationFn: async (logs: AuditLogEntry[]) => {
      const header = 'ID,Action,Document ID,Actor Name,Actor Principal,Timestamp,Details\n';
      const rows = logs
        .map((l) =>
          [
            l.id,
            l.action,
            l.documentId,
            `"${l.actorName}"`,
            l.actorPrincipal,
            new Date(l.timestamp).toISOString(),
            `"${l.details || ''}"`,
          ].join(',')
        )
        .join('\n');
      return header + rows;
    },
  });
}

// ── Document Version History (client-side localStorage) ───────────────────────

export interface DocumentVersion {
  versionId: string;
  documentId: string;
  editorName: string;
  editorPrincipal: string;
  timestamp: number;
  snapshot: DocumentMetadata;
  changedFields: string[];
}

const VERSION_HISTORY_KEY = 'document_version_history';

function getStoredVersions(): DocumentVersion[] {
  try {
    const raw = localStorage.getItem(VERSION_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function appendDocumentVersion(version: Omit<DocumentVersion, 'versionId'>) {
  const versions = getStoredVersions();
  const newVersion: DocumentVersion = {
    ...version,
    versionId: `${Date.now()}-${Math.random()}`,
  };
  versions.unshift(newVersion);
  const trimmed = versions.slice(0, 5000);
  localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(trimmed));
}

export function useGetDocumentVersions(documentId: string | null) {
  return useQuery<DocumentVersion[]>({
    queryKey: ['documentVersions', documentId],
    queryFn: async () => {
      if (!documentId) return [];
      return getStoredVersions().filter((v) => v.documentId === documentId);
    },
    enabled: !!documentId,
  });
}

export function useRestoreDocumentVersion() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      version,
    }: {
      version: DocumentVersion;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateDocument(version.documentId, version.snapshot);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

// ── Backup Health (client-side simulation) ────────────────────────────────────

export interface BackupRecord {
  id: string;
  type: 'incremental' | 'full';
  timestamp: number;
  documentCount: number;
  status: 'healthy' | 'warning' | 'error';
}

const BACKUP_HISTORY_KEY = 'backup_history';

function getStoredBackups(): BackupRecord[] {
  try {
    const raw = localStorage.getItem(BACKUP_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function useGetBackupHealthStatus() {
  return useQuery({
    queryKey: ['backupHealth'],
    queryFn: async () => {
      const backups = getStoredBackups();
      const latest = backups[0] || null;
      const isHealthy =
        latest !== null && Date.now() - latest.timestamp < 25 * 60 * 60 * 1000;
      return {
        latest,
        isHealthy,
        lastBackupTime: latest?.timestamp ?? null,
      };
    },
  });
}

export function useGetBackupHistory() {
  return useQuery<BackupRecord[]>({
    queryKey: ['backupHistory'],
    queryFn: async () => {
      return getStoredBackups().slice(0, 10);
    },
  });
}

export function useCreateBackupSnapshot() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      const allDocs = await actor.filterDocuments({});
      const backups = getStoredBackups();
      const isFullBackup = backups.length === 0 || backups.length % 7 === 0;
      const newBackup: BackupRecord = {
        id: `backup-${Date.now()}`,
        type: isFullBackup ? 'full' : 'incremental',
        timestamp: Date.now(),
        documentCount: allDocs.length,
        status: 'healthy',
      };
      const updated = [newBackup, ...backups].slice(0, 100);
      localStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(updated));
      return newBackup;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backupHealth'] });
      queryClient.invalidateQueries({ queryKey: ['backupHistory'] });
    },
  });
}
