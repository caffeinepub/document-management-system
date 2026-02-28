import Map "mo:core/Map";
import Array "mo:core/Array";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Float "mo:core/Float";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Migration "migration";
import Principal "mo:core/Principal";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";
import Storage "blob-storage/Storage";
import MixinStorage "blob-storage/Mixin";

// Apply migration on upgrade
(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  include MixinStorage();

  // Types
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

  module DocumentType {
    public type DocumentType = {
      #customerInvoice;
      #vendorInvoice;
      #receipt;
      #customsEntry;
    };

    public func compare(a : DocumentType, b : DocumentType) : Order.Order {
      func variantOrder(docType : DocumentType) : Nat {
        switch (docType) {
          case (#customerInvoice) { 0 };
          case (#vendorInvoice) { 1 };
          case (#receipt) { 2 };
          case (#customsEntry) { 3 };
        };
      };
      Nat.compare(variantOrder(a), variantOrder(b));
    };
  };

  public type DocumentType = DocumentType.DocumentType;

  public type ExtractionResult = {
    documentId : Text;
    vendorName : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    issueDate : Time.Time;
    dueDate : Time.Time;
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
    uploadTime : Time.Time;
  };

  public type DocumentMetadata = {
    id : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    vendorCustomerId : Text;
    vendorCategory : Text;
    customsHsCode : ?Text;
    issueDate : Time.Time;
    dueDate : Time.Time;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
    currency : Currency;
    paymentStatus : PaymentStatus;
    documentStatus : DocumentStatus;
    uploadDate : Time.Time;
    notes : Text;
    batchIds : [Text];
    fileBlobs : [Storage.ExternalBlob];
    extractedFields : [ExtractionResult];
  };

  type InternalDocumentMetadata = {
    id : Text;
    docType : DocumentType;
    invoiceNumber : Text;
    vendorCustomerId : Text;
    vendorCategory : Text;
    customsHsCode : ?Text;
    issueDate : Time.Time;
    dueDate : Time.Time;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
    currency : Currency;
    paymentStatus : PaymentStatus;
    documentStatus : DocumentStatus;
    uploadDate : Time.Time;
    notes : Text;
    batchIds : List.List<Text>;
    fileBlobs : List.List<Storage.ExternalBlob>;
    extractedFields : List.List<ExtractionResult>;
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

  // User profile type required by the frontend
  public type UserRole = {
    #admin;
    #accountant;
    #viewer;
  };

  public type UserProfile = {
    name : Text;
    role : UserRole;
  };

  let documents = Map.empty<Text, InternalDocumentMetadata>();
  let vendors = Map.empty<Text, Entity>();
  let customers = Map.empty<Text, Entity>();
  let batches = Map.empty<Text, DocumentBatchUpload>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  // ── User Profile Management ────────────────────────────────────────────────

  /// Add a new user profile. Requires admin role.
  public shared ({ caller }) func createUser(principal : Principal, fullName : Text, role : UserRole) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can create users");
    };
    if (userProfiles.containsKey(principal)) {
      Runtime.trap("User already exists");
    };
    let newUser : UserProfile = {
      name = fullName;
      role;
    };
    userProfiles.add(principal, newUser);
  };

  /// Assign or change a user's role (admin only).
  public shared ({ caller }) func assignRole(user : Principal, newRole : UserRole) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can assign roles");
    };
    switch (userProfiles.get(user)) {
      case (?profile) {
        let updatedProfile : UserProfile = { profile with role = newRole };
        userProfiles.add(user, updatedProfile);
      };
      case (null) { Runtime.trap("User not found") };
    };
  };

  // ── User Profile Functions (required by frontend) ──────────────────────────

  /// Get the caller's own profile. Requires at least #user role (accountant or admin).
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can get their profile");
    };
    userProfiles.get(caller);
  };

  /// Save the caller's own profile name only. Role changes are not permitted here.
  /// Requires at least #user role (accountant or admin).
  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save their profile");
    };
    // Prevent privilege escalation: callers cannot change their own role via this endpoint.
    // The role stored is always the existing role (or viewer for new profiles).
    let existingRole : UserRole = switch (userProfiles.get(caller)) {
      case (?existing) { existing.role };
      case (null) { #viewer };
    };
    let safeProfile : UserProfile = {
      name = profile.name;
      role = existingRole;
    };
    userProfiles.add(caller, safeProfile);
  };

  /// Get another user's profile. Admins can view any profile; users can only view their own.
  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  /// List all user profiles (admin only).
  public query ({ caller }) func getAllUserProfiles() : async [UserProfile] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can list users");
    };
    userProfiles.values().toArray();
  };

  /// Delete a user profile (admin only).
  public shared ({ caller }) func deleteUserProfile(user : Principal) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete user profiles");
    };
    switch (userProfiles.get(user)) {
      case (?_) { userProfiles.remove(user) };
      case (null) { Runtime.trap("User not found") };
    };
  };

  // ── Entity Management ──────────────────────────────────────────────────────

  // Add or update a vendor/customer entity.
  // Requires at least #user role (accountant or admin).
  public shared ({ caller }) func addEntity(entity : Entity) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save entities");
    };
    switch (entity.entityType) {
      case (#vendor) { vendors.add(entity.id, entity) };
      case (#customer) { customers.add(entity.id, entity) };
    };
  };

  // Delete an entity by id and type. Requires admin role.
  public shared ({ caller }) func deleteEntity(id : Text, entityType : EntityType) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete entities");
    };
    switch (entityType) {
      case (#vendor) { vendors.remove(id) };
      case (#customer) { customers.remove(id) };
    };
  };

  /// Read a vendor by id. Accessible to all authenticated users (including viewers/guests).
  public query func getVendor(id : Text) : async Entity {
    switch (vendors.get(id)) {
      case (?v) { v };
      case (null) { Runtime.trap("Vendor not found") };
    };
  };

  /// Read a customer by id. Accessible to all authenticated users (including viewers/guests).
  public query func getCustomer(id : Text) : async Entity {
    switch (customers.get(id)) {
      case (?c) { c };
      case (null) { Runtime.trap("Customer not found") };
    };
  };

  /// List all vendors. Accessible to all (including guests/viewers).
  public query func getAllVendors() : async [Entity] {
    vendors.values().toArray();
  };

  /// List all customers. Accessible to all (including guests/viewers).
  public query func getAllCustomers() : async [Entity] {
    customers.values().toArray();
  };

  // ── Document Management ────────────────────────────────────────────────────

  /// Add a new document.
  /// Requires at least #user role (accountant or admin).
  public shared ({ caller }) func addDocument(doc : DocumentMetadata) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save documents");
    };
    if (documents.containsKey(doc.id)) {
      Runtime.trap("Document with this ID already exists");
    };

    let internalDoc : InternalDocumentMetadata = {
      id = doc.id;
      docType = doc.docType;
      invoiceNumber = doc.invoiceNumber;
      vendorCustomerId = doc.vendorCustomerId;
      vendorCategory = doc.vendorCategory;
      customsHsCode = doc.customsHsCode;
      issueDate = doc.issueDate;
      dueDate = doc.dueDate;
      netAmount = doc.netAmount;
      vatAmount = doc.vatAmount;
      totalAmount = doc.totalAmount;
      currency = doc.currency;
      paymentStatus = doc.paymentStatus;
      documentStatus = doc.documentStatus;
      uploadDate = doc.uploadDate;
      notes = doc.notes;
      batchIds = List.fromArray(doc.batchIds);
      fileBlobs = List.fromArray(doc.fileBlobs);
      extractedFields = List.fromArray(doc.extractedFields);
    };

    documents.add(doc.id, internalDoc);
  };

  /// Delete a document by id. Requires admin role.
  public shared ({ caller }) func deleteDocument(id : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can delete documents");
    };
    documents.remove(id);
  };

  /// Update a document. Requires at least #user role (accountant or admin).
  public shared ({ caller }) func updateDocument(id : Text, updatedDoc : DocumentMetadata) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only admins and accountants can update documents");
    };

    let internalDoc : InternalDocumentMetadata = {
      id = updatedDoc.id;
      docType = updatedDoc.docType;
      invoiceNumber = updatedDoc.invoiceNumber;
      vendorCustomerId = updatedDoc.vendorCustomerId;
      vendorCategory = updatedDoc.vendorCategory;
      customsHsCode = updatedDoc.customsHsCode;
      issueDate = updatedDoc.issueDate;
      dueDate = updatedDoc.dueDate;
      netAmount = updatedDoc.netAmount;
      vatAmount = updatedDoc.vatAmount;
      totalAmount = updatedDoc.totalAmount;
      currency = updatedDoc.currency;
      paymentStatus = updatedDoc.paymentStatus;
      documentStatus = updatedDoc.documentStatus;
      uploadDate = updatedDoc.uploadDate;
      notes = updatedDoc.notes;
      batchIds = List.fromArray(updatedDoc.batchIds);
      fileBlobs = List.fromArray(updatedDoc.fileBlobs);
      extractedFields = List.fromArray(updatedDoc.extractedFields);
    };

    documents.add(id, internalDoc);
  };

  func toPublicDocumentMetadata(internal : InternalDocumentMetadata) : DocumentMetadata {
    {
      id = internal.id;
      docType = internal.docType;
      invoiceNumber = internal.invoiceNumber;
      vendorCustomerId = internal.vendorCustomerId;
      vendorCategory = internal.vendorCategory;
      customsHsCode = internal.customsHsCode;
      issueDate = internal.issueDate;
      dueDate = internal.dueDate;
      netAmount = internal.netAmount;
      vatAmount = internal.vatAmount;
      totalAmount = internal.totalAmount;
      currency = internal.currency;
      paymentStatus = internal.paymentStatus;
      documentStatus = internal.documentStatus;
      uploadDate = internal.uploadDate;
      notes = internal.notes;
      batchIds = internal.batchIds.toArray();
      fileBlobs = internal.fileBlobs.toArray();
      extractedFields = internal.extractedFields.toArray();
    };
  };

  /// Get a single document by id. Accessible to all (viewers/guests can read).
  public query func getDocument(id : Text) : async DocumentMetadata {
    switch (documents.get(id)) {
      case (?d) {
        toPublicDocumentMetadata(d);
      };
      case (null) { Runtime.trap("Document not found") };
    };
  };

  /// Full-text search by invoice number. Accessible to all (viewers/guests can read).
  public query func searchDocumentsByInvoiceNumber(searchText : Text) : async [DocumentMetadata] {
    let filtered = List.empty<DocumentMetadata>();
    documents.values().forEach(
      func(doc) {
        if (doc.invoiceNumber.contains(#text searchText)) {
          let publicDoc = toPublicDocumentMetadata(doc);
          filtered.add(publicDoc);
        };
      }
    );
    filtered.toArray();
  };

  public type DocumentFilter = {
    invoiceNumber : ?Text;
    issueDateRange : ?{
      start : Time.Time;
      end : Time.Time;
    };
    dueDateRange : ?{
      start : Time.Time;
      end : Time.Time;
    };
    vendorCustomerId : ?Text;
    vendorCategory : ?Text;
    hsCode : ?Text;
    netAmountRange : ?{
      min : Float;
      max : Float;
    };
    totalAmountRange : ?{
      min : Float;
      max : Float;
    };
    paymentStatus : ?PaymentStatus;
    docType : ?DocumentType;
    documentStatus : ?DocumentStatus;
  };

  /// Advanced document filtering with multiple criteria. Accessible to all.
  public query func filterDocuments(filter : DocumentFilter) : async [DocumentMetadata] {
    let filtered = List.empty<DocumentMetadata>();

    documents.values().forEach(
      func(doc) {
        let invoiceMatch = switch (filter.invoiceNumber) {
          case (?searchText) {
            doc.invoiceNumber.contains(#text searchText);
          };
          case (null) { true };
        };

        let dateMatch = switch (filter.issueDateRange) {
          case (?range) {
            doc.issueDate >= range.start and doc.issueDate <= range.end
          };
          case (null) { true };
        };

        let dueDateMatch = switch (filter.dueDateRange) {
          case (?range) {
            doc.dueDate >= range.start and doc.dueDate <= range.end
          };
          case (null) { true };
        };

        let vendorCustomerMatch = switch (filter.vendorCustomerId) {
          case (?id) { doc.vendorCustomerId == id };
          case (null) { true };
        };

        let categoryMatch = switch (filter.vendorCategory) {
          case (?cat) { doc.vendorCategory == cat };
          case (null) { true };
        };

        let hsCodeMatch = switch (filter.hsCode) {
          case (?hs) {
            switch (doc.customsHsCode) {
              case (?docHs) { docHs == hs };
              case (null) { false };
            };
          };
          case (null) { true };
        };

        let netAmountMatch = switch (filter.netAmountRange) {
          case (?range) {
            doc.netAmount >= range.min and doc.netAmount <= range.max
          };
          case (null) { true };
        };

        let totalAmountMatch = switch (filter.totalAmountRange) {
          case (?range) {
            doc.totalAmount >= range.min and doc.totalAmount <= range.max
          };
          case (null) { true };
        };

        let statusMatch = switch (filter.paymentStatus) {
          case (?status) { doc.paymentStatus == status };
          case (null) { true };
        };

        let typeMatch = switch (filter.docType) {
          case (?typ) { doc.docType == typ };
          case (null) { true };
        };

        let docStatMatch = switch (filter.documentStatus) {
          case (?docStat) { doc.documentStatus == docStat };
          case (null) { true };
        };

        if (invoiceMatch and dateMatch and dueDateMatch and vendorCustomerMatch and categoryMatch and hsCodeMatch and netAmountMatch and totalAmountMatch and statusMatch and typeMatch and docStatMatch) {
          let publicDoc = toPublicDocumentMetadata(doc);
          filtered.add(publicDoc);
        };
      }
    );

    filtered.toArray();
  };

  // ── VAT / Expense Reports ──────────────────────────────────────────────────

  public type VatReportBreakdown = {
    docType : DocumentType;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
  };

  public type VendorCategoryBreakdown = {
    category : Text;
    netAmount : Float;
    vatAmount : Float;
    totalAmount : Float;
  };

  public type MonthlyVatReport = {
    totalNet : Float;
    totalVat : Float;
    totalAmount : Float;
    byDocType : [VatReportBreakdown];
    byVendorCategory : [VendorCategoryBreakdown];
  };

  /// Monthly VAT and expense summary report.
  /// Requires at least #user role (accountant or admin) — viewers cannot export reports.
  public query ({ caller }) func getMonthlyReport(year : Int, month : Int) : async MonthlyVatReport {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can generate reports");
    };

    let millisecondsInDay = 86_400_000_000_000;
    let daysInTypicalMonth = 30;
    let millisecondsInMonth = millisecondsInDay * daysInTypicalMonth;
    let startDate = 0 + year * 12 * millisecondsInMonth + (month - 1) * millisecondsInMonth;
    let endDate = startDate + millisecondsInMonth - 1;

    let filtered = List.empty<InternalDocumentMetadata>();
    documents.values().forEach(
      func(doc) {
        if (doc.issueDate >= startDate and doc.issueDate <= endDate) {
          filtered.add(doc);
        };
      }
    );

    let breakdownByDocType = Map.empty<DocumentType, VatReportBreakdown>();
    let breakdownByVendorCategory = Map.empty<Text, VendorCategoryBreakdown>();
    var totalNet = 0.0;
    var totalVat = 0.0;
    var totalAmount = 0.0;

    filtered.toArray().forEach(
      func(doc) {
        let docTypeBreakdown = switch (breakdownByDocType.get(doc.docType)) {
          case (?existing) {
            {
              existing with
              netAmount = existing.netAmount + doc.netAmount;
              vatAmount = existing.vatAmount + doc.vatAmount;
              totalAmount = existing.totalAmount + doc.totalAmount;
            };
          };
          case (null) {
            {
              docType = doc.docType;
              netAmount = doc.netAmount;
              vatAmount = doc.vatAmount;
              totalAmount = doc.totalAmount;
            };
          };
        };
        breakdownByDocType.add(doc.docType, docTypeBreakdown);

        let categoryBreakdown = switch (breakdownByVendorCategory.get(doc.vendorCategory)) {
          case (?existing) {
            {
              existing with
              netAmount = existing.netAmount + doc.netAmount;
              vatAmount = existing.vatAmount + doc.vatAmount;
              totalAmount = existing.totalAmount + doc.totalAmount;
            };
          };
          case (null) {
            {
              category = doc.vendorCategory;
              netAmount = doc.netAmount;
              vatAmount = doc.vatAmount;
              totalAmount = doc.totalAmount;
            };
          };
        };
        breakdownByVendorCategory.add(doc.vendorCategory, categoryBreakdown);

        totalNet += doc.netAmount;
        totalVat += doc.vatAmount;
        totalAmount += doc.totalAmount;
      }
    );

    // Convert breakdowns to arrays
    let byDocTypeArr = breakdownByDocType.values().toArray();
    let byCategoryArr = breakdownByVendorCategory.values().toArray();

    {
      totalNet;
      totalVat;
      totalAmount;
      byDocType = byDocTypeArr;
      byVendorCategory = byCategoryArr;
    };
  };

  // Batch Upload
  public shared ({ caller }) func addDocumentBatch(documentBatchUpload : DocumentBatchUpload) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add document batches");
    };
    batches.add(documentBatchUpload.batchId, documentBatchUpload);
  };

  /// Get a document batch by id. Accessible to all (viewers/guests can read).
  public query func getDocumentBatch(id : Text) : async DocumentBatchUpload {
    switch (batches.get(id)) {
      case (?b) { b };
      case (null) { Runtime.trap("Batch not found") };
    };
  };
};
