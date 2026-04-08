const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;
let supabaseAdmin = null;

// Initialize Supabase clients
if (supabaseUrl && supabaseAnonKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    if (supabaseServiceKey) {
      supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    }
    
    console.log('');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║   ✅ SUPABASE CONFIGURÉ                                   ║');
    console.log(`║   URL: ${supabaseUrl}                        ║`);
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('');
  } catch (error) {
    console.log('⚠️ Erreur Supabase:', error.message);
    console.log('⚠️ Le serveur fonctionnera sans base de données');
  }
} else {
  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                                                            ║');
  console.log('║   ⚠️  SUPABASE NON CONFIGURÉ                              ║');
  console.log('║                                                            ║');
  console.log('║   Configurez SUPABASE_URL et SUPABASE_ANON_KEY           ║');
  console.log('║   dans le fichier .env                                    ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
}

module.exports = {
  supabase,
  supabaseAdmin,
  isConfigured: !!(supabaseUrl && supabaseAnonKey)
};
