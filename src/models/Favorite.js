const { supabaseAdmin } = require('../config/db');

class Favorite {
  static table = 'favorites';

  static async create(favoriteData) {
    const existing = await this.findOne(favoriteData.userId, favoriteData.propertyId);
    if (existing) return existing;

    const favorite = {
      ...favoriteData,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([favorite])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  static async findOne(userId, propertyId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('userId', userId)
      .eq('propertyId', propertyId)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  static async findByUser(userId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .eq('userId', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  static async delete(userId, propertyId) {
    const favorite = await this.findOne(userId, propertyId);
    if (!favorite) return { success: false };
    
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', favorite.id);
    
    if (error) throw error;
    return { success: true };
  }

  static async isFavorite(userId, propertyId) {
    const favorite = await this.findOne(userId, propertyId);
    return !!favorite;
  }
}

module.exports = Favorite;
