const { db } = require('../config/db');

class Admin {
  static collection = 'admins';

  static async findById(id) {
    const doc = await db.collection(this.collection).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  }

  static async findByEmail(email) {
    const snapshot = await db.collection(this.collection)
      .where('email', '==', email)
      .limit(1)
      .get();
    
    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  static async create(adminData) {
    const adminRef = db.collection(this.collection).doc();
    const admin = {
      id: adminRef.id,
      ...adminData,
      role: 'admin',
      createdAt: new Date().toISOString()
    };
    await adminRef.set(admin);
    return admin;
  }
}

module.exports = Admin;
