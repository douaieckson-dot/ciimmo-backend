const { db } = require('../config/db');

class Client {
  static collection = 'clients';

  static async create(clientData) {
    const clientRef = db.collection(this.collection).doc();
    const client = {
      id: clientRef.id,
      ...clientData,
      status: 'active', // active, inactive
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await clientRef.set(client);
    return client;
  }

  static async findById(id) {
    const clientDoc = await db.collection(this.collection).doc(id).get();
    if (!clientDoc.exists) return null;
    return { id: clientDoc.id, ...clientDoc.data() };
  }

  static async findByOwner(ownerId) {
    const snapshot = await db.collection(this.collection)
      .where('ownerId', '==', ownerId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const clients = [];
    snapshot.forEach(doc => {
      clients.push({ id: doc.id, ...doc.data() });
    });
    return clients;
  }

  static async findByTenantId(tenantId) {
    const snapshot = await db.collection(this.collection)
      .where('tenantId', '==', tenantId)
      .limit(1)
      .get();
    
    if (snapshot.empty) return null;
    const clientDoc = snapshot.docs[0];
    return { id: clientDoc.id, ...clientDoc.data() };
  }

  static async update(id, clientData) {
    const clientRef = db.collection(this.collection).doc(id);
    const updateData = {
      ...clientData,
      updatedAt: new Date().toISOString()
    };
    await clientRef.update(updateData);
    return this.findById(id);
  }

  static async updateStatus(id, status) {
    const clientRef = db.collection(this.collection).doc(id);
    await clientRef.update({
      status,
      updatedAt: new Date().toISOString()
    });
    return this.findById(id);
  }

  static async delete(id) {
    await db.collection(this.collection).doc(id).update({
      status: 'inactive',
      updatedAt: new Date().toISOString()
    });
    return { success: true };
  }

  static async addNote(id, note) {
    const client = await this.findById(id);
    if (!client) return null;
    
    const notes = client.notes || [];
    notes.push({
      content: note,
      createdAt: new Date().toISOString()
    });
    
    return this.update(id, { notes });
  }
}

module.exports = Client;
