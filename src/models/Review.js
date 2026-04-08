const { supabaseAdmin } = require('../config/db');
const Property = require('./Property');

class Review {
  static table = 'reviews';

  static async create(reviewData) {
    const review = {
      ...reviewData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([review])
      .select()
      .single();
    
    if (error) throw error;

    await this.updatePropertyRating(reviewData.propertyId);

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
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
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

  static async update(id, reviewData) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .update({ ...reviewData, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;

    const review = await this.findById(id);
    await this.updatePropertyRating(review.propertyId);
    
    return data;
  }

  static async delete(id) {
    const review = await this.findById(id);
    if (!review) return { success: false };
    
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    await this.updatePropertyRating(review.propertyId);
    
    return { success: true };
  }

  static async updatePropertyRating(propertyId) {
    const reviews = await this.findByProperty(propertyId);
    
    if (reviews.length === 0) return;
    
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;
    
    await Property.update(propertyId, {
      rating: Math.round(averageRating * 10) / 10,
      reviewCount: reviews.length
    });
  }
}

module.exports = Review;
