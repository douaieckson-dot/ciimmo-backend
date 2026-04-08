const { supabaseAdmin } = require('../config/db');

class Reservation {
  static table = 'reservations';

  static async create(reservationData) {
    const reservation = {
      ...reservationData,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([reservation])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async findById(id) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  static async findByTenant(tenantId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('tenantId', tenantId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  static async findByOwner(ownerId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('ownerId', ownerId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  static async findByProperty(propertyId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('propertyId', propertyId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  static async update(id, data) {
    const { data: updated, error } = await supabaseAdmin
      .from(this.table)
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return updated;
  }

  static async updateStatus(id, status) {
    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!validStatuses.includes(status)) {
      throw new Error('Statut invalide');
    }
    return this.update(id, { status });
  }

  static async delete(id) {
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }

  static async checkAvailability(propertyId, date, timeSlot) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('id')
      .eq('propertyId', propertyId)
      .eq('date', date)
      .eq('timeSlot', timeSlot)
      .in('status', ['pending', 'confirmed']);
    
    if (error) throw error;
    return !data || data.length === 0;
  }

  static async getStatsByOwner(ownerId) {
    const reservations = await this.findByOwner(ownerId);
    
    return {
      total: reservations.length,
      pending: reservations.filter(r => r.status === 'pending').length,
      confirmed: reservations.filter(r => r.status === 'confirmed').length,
      completed: reservations.filter(r => r.status === 'completed').length,
      cancelled: reservations.filter(r => r.status === 'cancelled').length
    };
  }
}

module.exports = Reservation;
