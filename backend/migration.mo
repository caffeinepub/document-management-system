import Map "mo:core/Map";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Array "mo:core/Array";
import Principal "mo:core/Principal";

module {
  type OldActor = {
    documents : Map.Map<Text, DocumentMetadata>;
    vendors : Map.Map<Text, Entity>;
    customers : Map.Map<Text, Entity>;
    userProfiles : Map.Map<Principal, UserProfile>;
  };

  public type EntityType = {
    #vendor;
    #customer;
  };

  public type Entity = {
    id : Text;
    name : Text;
    entityType : EntityType;
    category : Text;
    contactEmail : Text;
    contactPhone : Text;
    country : Text;
  };

  public type Currency = {
    #eur;
    #usd;
    #gbp;
    #other : Text;
  };

  public type PaymentStatus = {
    #paid;
    #unpaid;
    #overdue;
    #partial;
  };

  public type DocumentStatus = {
    #draft;
    #submitted;
    #reviewed;
    #approved;
    #archived;
  };

  public type DocumentType = {
    #customerInvoice;
    #vendorInvoice;
    #receipt;
    #customsEntry;
  };

  public type ExtractionResult = {
    documentId : Text;
    vendorName : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    issueDate : Int;
    dueDate : Int;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
    currency : Currency;
    isDuplicate : Bool;
  };

  public type DocumentBatchUpload = {
    batchId : Text;
    size : Nat;
    results : [ExtractionResult];
    uploadTime : Int;
  };

  public type DocumentMetadata = {
    id : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    vendorCustomerId : Text;
    vendorCategory : Text;
    customsHsCode : ?Text;
    issueDate : Int;
    dueDate : Int;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
    currency : Currency;
    paymentStatus : PaymentStatus;
    documentStatus : DocumentStatus;
    uploadDate : Int;
    notes : Text;
    fileBlob : Blob;
  };

  public type UserRole = {
    #admin;
    #accountant;
    #viewer;
  };

  public type UserProfile = {
    name : Text;
    role : UserRole;
  };

  // Migrated document metadata with new batch and extracted fields support
  public type NewDocumentMetadata = {
    id : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    vendorCustomerId : Text;
    vendorCategory : Text;
    customsHsCode : ?Text;
    issueDate : Int;
    dueDate : Int;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
    currency : Currency;
    paymentStatus : PaymentStatus;
    documentStatus : DocumentStatus;
    uploadDate : Int;
    notes : Text;
    batchIds : List.List<Text>;
    fileBlobs : List.List<Blob>;
    extractedFields : List.List<ExtractionResult>;
  };

  public type NewActor = {
    documents : Map.Map<Text, NewDocumentMetadata>;
    vendors : Map.Map<Text, Entity>;
    customers : Map.Map<Text, Entity>;
    userProfiles : Map.Map<Principal, UserProfile>;
    batches : Map.Map<Text, DocumentBatchUpload>;
  };

  // Map old document metadata to new format
  public func migrateDocumentMetadata(oldMetadata : DocumentMetadata) : NewDocumentMetadata {
    {
      id = oldMetadata.id;
      docType = oldMetadata.docType;
      invoiceNumber = oldMetadata.invoiceNumber;
      vendorCustomerId = oldMetadata.vendorCustomerId;
      vendorCategory = oldMetadata.vendorCategory;
      customsHsCode = oldMetadata.customsHsCode;
      issueDate = oldMetadata.issueDate;
      dueDate = oldMetadata.dueDate;
      netAmount = oldMetadata.netAmount;
      vatAmount = oldMetadata.vatAmount;
      totalAmount = oldMetadata.totalAmount;
      currency = oldMetadata.currency;
      paymentStatus = oldMetadata.paymentStatus;
      documentStatus = oldMetadata.documentStatus;
      uploadDate = oldMetadata.uploadDate;
      notes = oldMetadata.notes;
      batchIds = List.empty<Text>();
      fileBlobs = List.fromArray([oldMetadata.fileBlob]);
      extractedFields = List.empty<ExtractionResult>();
    };
  };

  public func run(old : OldActor) : NewActor {
    let migratedDocuments = old.documents.map<Text, DocumentMetadata, NewDocumentMetadata>(
      func(_id, oldDoc) { migrateDocumentMetadata(oldDoc) }
    );
    {
      documents = migratedDocuments;
      vendors = old.vendors;
      customers = old.customers;
      userProfiles = old.userProfiles;
      batches = Map.empty<Text, DocumentBatchUpload>();
    };
  };
};
