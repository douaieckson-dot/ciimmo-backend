const { supabaseAdmin } = require('../config/db');

class Property {
  static table = 'properties';

  static async create(propertyData) {
    const property = {
      ...propertyData,
      status: 'active',
      views: 0,
      favorites: 0,
      has3DTour: false,
      tourId: null,
      virtualTourURL: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([property])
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

  static async findAll(filters = {}, pagination = { page: 1, limit: 10 }) {
    let query = supabaseAdmin
      .from(this.table)
      .select('*', { count: 'exact' })
      .eq('status', 'active');

    if (filters.type) {
      query = query.eq('type', filters.type);
    }

    if (filters.location) {
      query = query.eq('city', filters.location);
    }

    if (filters.priceMin) {
      query = query.gte('price', parseInt(filters.priceMin));
    }

    if (filters.priceMax) {
      query = query.lte('price', parseInt(filters.priceMax));
    }

    if (filters.bedrooms) {
      query = query.eq('bedrooms', parseInt(filters.bedrooms));
    }

    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);
    query = query.order('created_at', { ascending: false });

    const { data, error, count } = await query;
    if (error) throw error;

    return {
      data: data || [],
      total: count || 0,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil((count || 0) / pagination.limit)
    };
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

  static async update(id, propertyData) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .update({ ...propertyData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async delete(id) {
    const { error } = await supabaseAdmin
      .from(this.table)
      .update({ status: 'deleted', updated_at: new Date().toISOString() })
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }

  static async incrementViews(id) {
    const property = await this.findById(id);
    if (property) {
      await supabaseAdmin
        .from(this.table)
        .update({ views: (property.views || 0) + 1 })
        .eq('id', id);
    }
  }

  static async search(searchQuery, filters = {}) {
    let query = supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('status', 'active')
      .limit(20);

    if (searchQuery) {
      query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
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

module.exports = Property;
