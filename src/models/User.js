const { supabaseAdmin } = require('../config/db');

class User {
  static table = 'users';

  static async create(userData) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([userData])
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

  static async findByEmail(email) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  static async findByPhone(phone) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('phone', phone)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  static async update(id, userData) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .update({ ...userData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async delete(id) {
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }

  static async findAll(filters = {}) {
    let query = supabaseAdmin.from(this.table).select('*');
    
    if (filters.accountType) {
      query = query.eq('accountType', filters.accountType);
    }
    
    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  static async find() {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*');
    
    if (error) throw error;
    return data || [];
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    return this.update(id, updateData);
  }
}

module.exports = User;
