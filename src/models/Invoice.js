const { db } = require('../config/db');

class Invoice {
  static collection = 'invoices';

  static async create(invoiceData) {
    const invoiceRef = db.collection(this.collection).doc();
    const invoiceNumber = `INV-${Date.now()}`;
    const invoice = {
      id: invoiceRef.id,
      invoiceNumber,
      ...invoiceData,
      status: 'pending', // pending, paid, overdue, cancelled
      createdAt: new Date().toISOString(),
      dueDate: invoiceData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString()
    };
    await invoiceRef.set(invoice);
    return invoice;
  }

  static async findById(id) {
    const invoiceDoc = await db.collection(this.collection).doc(id).get();
    if (!invoiceDoc.exists) return null;
    return { id: invoiceDoc.id, ...invoiceDoc.data() };
  }

  static async findByInvoiceNumber(invoiceNumber) {
    const invoices = await db.collection(this.collection)
      .where('invoiceNumber', '==', invoiceNumber)
      .limit(1)
      .get();
    
    if (invoices.empty) return null;
    const invoiceDoc = invoices.docs[0];
    return { id: invoiceDoc.id, ...invoiceDoc.data() };
  }

  static async findByTenant(tenantId) {
    const snapshot = await db.collection(this.collection)
      .where('tenantId', '==', tenantId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const invoices = [];
    snapshot.forEach(doc => {
      invoices.push({ id: doc.id, ...doc.data() });
    });
    return invoices;
  }

  static async findByOwner(ownerId) {
    const snapshot = await db.collection(this.collection)
      .where('ownerId', '==', ownerId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const invoices = [];
    snapshot.forEach(doc => {
      invoices.push({ id: doc.id, ...doc.data() });
    });
    return invoices;
  }

  static async findByContract(contractId) {
    const snapshot = await db.collection(this.collection)
      .where('contractId', '==', contractId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const invoices = [];
    snapshot.forEach(doc => {
      invoices.push({ id: doc.id, ...doc.data() });
    });
    return invoices;
  }

  static async findPending() {
    const snapshot = await db.collection(this.collection)
      .where('status', '==', 'pending')
      .orderBy('dueDate', 'asc')
      .get();
    
    const invoices = [];
    snapshot.forEach(doc => {
      invoices.push({ id: doc.id, ...doc.data() });
    });
    return invoices;
  }

  static async findOverdue() {
    const now = new Date().toISOString();
    const snapshot = await db.collection(this.collection)
      .where('status', '==', 'pending')
      .where('dueDate', '<', now)
      .get();
    
    const invoices = [];
    snapshot.forEach(doc => {
      invoices.push({ id: doc.id, ...doc.data() });
    });
    return invoices;
  }

  static async update(id, invoiceData) {
    const invoiceRef = db.collection(this.collection).doc(id);
    const updateData = {
      ...invoiceData,
      updatedAt: new Date().toISOString()
    };
    await invoiceRef.update(updateData);
    return this.findById(id);
  }

  static async markAsPaid(id, paymentData) {
    return this.update(id, {
      status: 'paid',
      paidAt: new Date().toISOString(),
      paymentMethod: paymentData.method,
      paymentReference: paymentData.reference
    });
  }

  static async cancel(id) {
    return this.update(id, { status: 'cancelled' });
  }

  static async delete(id) {
    await db.collection(this.collection).doc(id).delete();
    return { success: true };
  }
}

module.exports = Invoice;
