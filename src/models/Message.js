const { supabaseAdmin } = require('../config/db');

class Message {
  static table = 'messages';

  static async create(messageData) {
    const message = {
      ...messageData,
      read: false,
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from(this.table)
      .insert([message])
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

  static async findConversation(user1Id, user2Id) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .or(`conversationId.eq.${user1Id}_${user2Id},conversationId.eq.${user2Id}_${user1Id}`)
      .order('created_at', { ascending: true });
    
    if (error) throw error;
    return data || [];
  }

  static async findUserConversations(userId) {
    const { data, error } = await supabaseAdmin
      .from(this.table)
      .select('*')
      .contains('participants', [userId])
      .order('created_at', { ascending: false });
    
    if (error) throw error;

    const conversations = {};
    (data || []).forEach(msg => {
      const convId = msg.conversationId;
      if (!conversations[convId]) {
        conversations[convId] = msg;
      }
    });
    
    return Object.values(conversations);
  }

  static async markAsRead(conversationId, userId) {
    const { error } = await supabaseAdmin
      .from(this.table)
      .update({ read: true })
      .eq('conversationId', conversationId)
      .eq('receiverId', userId)
      .eq('read', false);
    
    if (error) throw error;
    return { success: true };
  }

  static async delete(id) {
    const { error } = await supabaseAdmin
      .from(this.table)
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }
}

module.exports = Message;
