const { supabaseAdmin } = require('../config/db');

class Tour3D {
  static table = 'tours3d';

  static async create(tourData) {
    const tour = {
      ...tourData,
      status: 'pending',
      views: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([tour])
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

  static async findByProperty(propertyId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('propertyId', propertyId)
      .eq('status', 'active');
    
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

  static async update(id, tourData) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .update({ ...tourData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async delete(id) {
    const tour = await this.findById(id);
    if (!tour) return null;
    
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }

  static async incrementViews(id) {
    const tour = await this.findById(id);
    if (tour) {
      await supabaseAdmin
        .from(this.table)
        .update({ views: (tour.views || 0) + 1 })
        .eq('id', id);
    }
  }

  static async setMatterportUrl(propertyId, ownerId, matterportUrl) {
    const existingTours = await this.findByProperty(propertyId);
    let tourData = existingTours[0];

    if (!tourData) {
      tourData = await this.create({
        propertyId,
        ownerId,
        panoramaUrls: [],
        matterportUrl,
        type: 'matterport'
      });
    } else {
      await this.update(tourData.id, { 
        matterportUrl,
        type: 'matterport',
        status: 'active'
      });
    }

    return tourData;
  }
}

module.exports = Tour3D;
