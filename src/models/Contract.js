const { db } = require('../config/db');

class Contract {
  static collection = 'contracts';

  static async create(contractData) {
    const contractRef = db.collection(this.collection).doc();
    const contract = {
      id: contractRef.id,
      ...contractData,
      status: 'draft', // draft, pending, active, expired, terminated
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await contractRef.set(contract);
    return contract;
  }

  static async findById(id) {
    const contractDoc = await db.collection(this.collection).doc(id).get();
    if (!contractDoc.exists) return null;
    return { id: contractDoc.id, ...contractDoc.data() };
  }

  static async findByTenant(tenantId) {
    const snapshot = await db.collection(this.collection)
      .where('tenantId', '==', tenantId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const contracts = [];
    snapshot.forEach(doc => {
      contracts.push({ id: doc.id, ...doc.data() });
    });
    return contracts;
  }

  static async findByOwner(ownerId) {
    const snapshot = await db.collection(this.collection)
      .where('ownerId', '==', ownerId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const contracts = [];
    snapshot.forEach(doc => {
      contracts.push({ id: doc.id, ...doc.data() });
    });
    return contracts;
  }

  static async findByProperty(propertyId) {
    const snapshot = await db.collection(this.collection)
      .where('propertyId', '==', propertyId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const contracts = [];
    snapshot.forEach(doc => {
      contracts.push({ id: doc.id, ...doc.data() });
    });
    return contracts;
  }

  static async findActive() {
    const snapshot = await db.collection(this.collection)
      .where('status', '==', 'active')
      .orderBy('startDate', 'desc')
      .get();
    
    const contracts = [];
    snapshot.forEach(doc => {
      contracts.push({ id: doc.id, ...doc.data() });
    });
    return contracts;
  }

  static async update(id, contractData) {
    const contractRef = db.collection(this.collection).doc(id);
    const updateData = {
      ...contractData,
      updatedAt: new Date().toISOString()
    };
    await contractRef.update(updateData);
    return this.findById(id);
  }

  static async updateStatus(id, status) {
    const contractRef = db.collection(this.collection).doc(id);
    await contractRef.update({
      status,
      updatedAt: new Date().toISOString()
    });
    return this.findById(id);
  }

  static async sign(id, signatureData) {
    return this.update(id, {
      status: 'active',
      signedAt: new Date().toISOString(),
      tenantSignature: signatureData.tenantSignature,
      ownerSignature: signatureData.ownerSignature
    });
  }

  static async terminate(id, reason) {
    return this.update(id, {
      status: 'terminated',
      terminatedAt: new Date().toISOString(),
      terminationReason: reason
    });
  }

  static async delete(id) {
    await db.collection(this.collection).doc(id).delete();
    return { success: true };
  }
}

module.exports = Contract;
