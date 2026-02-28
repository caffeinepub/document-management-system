import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export type Time = bigint;
export interface DocumentMetadata {
    id: string;
    issueDate: Time;
    vendorCustomerId: string;
    paymentStatus: PaymentStatus;
    netAmount: number;
    extractedFields: Array<ExtractionResult>;
    batchIds: Array<string>;
    dueDate: Time;
    documentStatus: DocumentStatus;
    invoiceNumber: string;
    totalAmount: number;
    currency: Currency;
    notes: string;
    vendorCategory: string;
    fileBlobs: Array<ExternalBlob>;
    customsHsCode?: string;
    vatAmount: number;
    docType: DocumentType;
    uploadDate: Time;
}
export interface DocumentFilter {
    vendorCustomerId?: string;
    paymentStatus?: PaymentStatus;
    totalAmountRange?: {
        max: number;
        min: number;
    };
    documentStatus?: DocumentStatus;
    invoiceNumber?: string;
    vendorCategory?: string;
    dueDateRange?: {
        end: Time;
        start: Time;
    };
    docType?: DocumentType;
    issueDateRange?: {
        end: Time;
        start: Time;
    };
    netAmountRange?: {
        max: number;
        min: number;
    };
    hsCode?: string;
}
export interface VatReportBreakdown {
    netAmount: number;
    totalAmount: number;
    vatAmount: number;
    docType: DocumentType;
}
export type Currency = {
    __kind__: "eur";
    eur: null;
} | {
    __kind__: "gbp";
    gbp: null;
} | {
    __kind__: "usd";
    usd: null;
} | {
    __kind__: "other";
    other: string;
};
export interface ExtractionResult {
    issueDate: Time;
    netAmount: number;
    dueDate: Time;
    isDuplicate: boolean;
    invoiceNumber: string;
    totalAmount: number;
    currency: Currency;
    documentId: string;
    vatAmount: number;
    docType: DocumentType;
    vendorName: string;
}
export interface VendorCategoryBreakdown {
    netAmount: number;
    totalAmount: number;
    category: string;
    vatAmount: number;
}
export interface Entity {
    id: string;
    country: string;
    name: string;
    contactEmail: string;
    category: string;
    entityType: EntityType;
    contactPhone: string;
}
export interface DocumentBatchUpload {
    size: bigint;
    results: Array<ExtractionResult>;
    batchId: string;
    uploadTime: Time;
}
export interface MonthlyVatReport {
    byVendorCategory: Array<VendorCategoryBreakdown>;
    byDocType: Array<VatReportBreakdown>;
    totalNet: number;
    totalVat: number;
    totalAmount: number;
}
export interface UserProfile {
    name: string;
    role: UserRole;
}
export enum DocumentStatus {
    submitted = "submitted",
    approved = "approved",
    reviewed = "reviewed",
    draft = "draft",
    archived = "archived"
}
export enum DocumentType {
    receipt = "receipt",
    customerInvoice = "customerInvoice",
    vendorInvoice = "vendorInvoice",
    customsEntry = "customsEntry"
}
export enum EntityType {
    customer = "customer",
    vendor = "vendor"
}
export enum PaymentStatus {
    paid = "paid",
    unpaid = "unpaid",
    overdue = "overdue",
    partial = "partial"
}
export enum UserRole {
    accountant = "accountant",
    admin = "admin",
    viewer = "viewer"
}
export enum UserRole__1 {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    /**
     * / Add a new document.
     * / Requires at least #user role (accountant or admin).
     */
    addDocument(doc: DocumentMetadata): Promise<void>;
    addDocumentBatch(documentBatchUpload: DocumentBatchUpload): Promise<void>;
    addEntity(entity: Entity): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole__1): Promise<void>;
    /**
     * / Assign or change a user's role (admin only).
     */
    assignRole(user: Principal, newRole: UserRole): Promise<void>;
    /**
     * / Add a new user profile. Requires admin role.
     */
    createUser(principal: Principal, fullName: string, role: UserRole): Promise<void>;
    /**
     * / Delete a document by id. Requires admin role.
     */
    deleteDocument(id: string): Promise<void>;
    deleteEntity(id: string, entityType: EntityType): Promise<void>;
    /**
     * / Delete a user profile (admin only).
     */
    deleteUserProfile(user: Principal): Promise<void>;
    /**
     * / Advanced document filtering with multiple criteria. Accessible to all.
     */
    filterDocuments(filter: DocumentFilter): Promise<Array<DocumentMetadata>>;
    /**
     * / List all customers. Accessible to all (including guests/viewers).
     */
    getAllCustomers(): Promise<Array<Entity>>;
    /**
     * / List all user profiles (admin only).
     */
    getAllUserProfiles(): Promise<Array<UserProfile>>;
    /**
     * / List all vendors. Accessible to all (including guests/viewers).
     */
    getAllVendors(): Promise<Array<Entity>>;
    /**
     * / Get the caller's own profile. Requires at least #user role (accountant or admin).
     */
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole__1>;
    /**
     * / Read a customer by id. Accessible to all authenticated users (including viewers/guests).
     */
    getCustomer(id: string): Promise<Entity>;
    /**
     * / Get a single document by id. Accessible to all (viewers/guests can read).
     */
    getDocument(id: string): Promise<DocumentMetadata>;
    /**
     * / Get a document batch by id. Accessible to all (viewers/guests can read).
     */
    getDocumentBatch(id: string): Promise<DocumentBatchUpload>;
    /**
     * / Monthly VAT and expense summary report.
     * / Requires at least #user role (accountant or admin) — viewers cannot export reports.
     */
    getMonthlyReport(year: bigint, month: bigint): Promise<MonthlyVatReport>;
    /**
     * / Get another user's profile. Admins can view any profile; users can only view their own.
     */
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    /**
     * / Read a vendor by id. Accessible to all authenticated users (including viewers/guests).
     */
    getVendor(id: string): Promise<Entity>;
    isCallerAdmin(): Promise<boolean>;
    /**
     * / Save the caller's own profile name only. Role changes are not permitted here.
     * / Requires at least #user role (accountant or admin).
     */
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    /**
     * / Full-text search by invoice number. Accessible to all (viewers/guests can read).
     */
    searchDocumentsByInvoiceNumber(searchText: string): Promise<Array<DocumentMetadata>>;
    /**
     * / Update a document. Requires at least #user role (accountant or admin).
     */
    updateDocument(id: string, updatedDoc: DocumentMetadata): Promise<void>;
}
