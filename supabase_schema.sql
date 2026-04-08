-- ===========================================
-- CIIMMO - Script de création des tables
-- Côte d'Ivoire Immobilier Platform
-- ===========================================

-- Table: users
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT,
  phone TEXT UNIQUE,
  firstName TEXT,
  lastName TEXT,
  accountType TEXT DEFAULT 'locataire' CHECK (accountType IN ('proprietaire', 'locataire', 'admin')),
  avatar TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  emailVerified BOOLEAN DEFAULT false,
  phoneVerified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: properties
CREATE TABLE IF NOT EXISTS properties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ownerId UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('appartement', 'maison', 'studio', 'villa', 'bureau', 'local')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'pending', 'rented', 'sold', 'deleted')),
  price DECIMAL(12, 2) NOT NULL,
  priceType TEXT DEFAULT 'monthly' CHECK (priceType IN ('monthly', 'yearly', 'sale')),
  location TEXT,
  city TEXT,
  neighborhood TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  bedrooms INTEGER DEFAULT 0,
  bathrooms INTEGER DEFAULT 0,
  area DECIMAL(10, 2),
  floor INTEGER,
  totalFloors INTEGER,
  images TEXT[] DEFAULT '{}',
  amenities TEXT[] DEFAULT '{}',
  has3DTour BOOLEAN DEFAULT false,
  tourId UUID,
  virtualTourURL TEXT,
  views INTEGER DEFAULT 0,
  favorites INTEGER DEFAULT 0,
  rating DECIMAL(3, 2),
  reviewCount INTEGER DEFAULT 0,
  available BOOLEAN DEFAULT true,
  immediate BOOLEAN DEFAULT false,
  searchKeywords TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversationId TEXT NOT NULL,
  senderId UUID REFERENCES users(id) ON DELETE CASCADE,
  receiverId UUID REFERENCES users(id) ON DELETE CASCADE,
  propertyId UUID REFERENCES properties(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  participants UUID[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: reservations
CREATE TABLE IF NOT EXISTS reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenantId UUID REFERENCES users(id) ON DELETE CASCADE,
  ownerId UUID REFERENCES users(id) ON DELETE CASCADE,
  propertyId UUID REFERENCES properties(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  timeSlot TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  notes TEXT,
  tenantPhone TEXT,
  tenantEmail TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: tours3d
CREATE TABLE IF NOT EXISTS tours3d (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propertyId UUID REFERENCES properties(id) ON DELETE CASCADE,
  ownerId UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'panorama' CHECK (type IN ('panorama', 'matterport', 'model3d')),
  panoramaUrls TEXT[] DEFAULT '{}',
  matterportUrl TEXT,
  modelUrl TEXT,
  modelFileName TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: favorites
CREATE TABLE IF NOT EXISTS favorites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  userId UUID REFERENCES users(id) ON DELETE CASCADE,
  propertyId UUID REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(userId, propertyId)
);

-- Table: reviews
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propertyId UUID REFERENCES properties(id) ON DELETE CASCADE,
  userId UUID REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===========================================
-- INDEX pour améliorer les performances
-- ===========================================

CREATE INDEX IF NOT EXISTS idx_properties_ownerId ON properties(ownerId);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(type);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_messages_conversationId ON messages(conversationId);
CREATE INDEX IF NOT EXISTS idx_messages_senderId ON messages(senderId);
CREATE INDEX IF NOT EXISTS idx_messages_receiverId ON messages(receiverId);
CREATE INDEX IF NOT EXISTS idx_reservations_tenantId ON reservations(tenantId);
CREATE INDEX IF NOT EXISTS idx_reservations_ownerId ON reservations(ownerId);
CREATE INDEX IF NOT EXISTS idx_reservations_propertyId ON reservations(propertyId);
CREATE INDEX IF NOT EXISTS idx_favorites_userId ON favorites(userId);
CREATE INDEX IF NOT EXISTS idx_reviews_propertyId ON reviews(propertyId);

-- ===========================================
-- ROW LEVEL SECURITY (RLS)
-- ===========================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tours3d ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Politiques pour les utilisateurs
CREATE POLICY "Public can view users" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Politiques pour les propriétés
CREATE POLICY "Public can view active properties" ON properties FOR SELECT USING (status = 'active' OR status = 'pending');
CREATE POLICY "Owners can insert own properties" ON properties FOR INSERT WITH CHECK (auth.uid() = ownerId);
CREATE POLICY "Owners can update own properties" ON properties FOR UPDATE USING (auth.uid() = ownerId);

-- Politiques pour les messages
CREATE POLICY "Users can view their messages" ON messages FOR SELECT 
  USING (auth.uid() = senderId OR auth.uid() = receiverId);
CREATE POLICY "Users can insert messages" ON messages FOR INSERT 
  WITH CHECK (auth.uid() = senderId);

-- Politiques pour les réservations
CREATE POLICY "Users can view their reservations" ON reservations FOR SELECT 
  USING (auth.uid() = tenantId OR auth.uid() = ownerId);
CREATE POLICY "Tenants can insert reservations" ON reservations FOR INSERT 
  WITH CHECK (auth.uid() = tenantId);

-- Politiques pour les favoris
CREATE POLICY "Users can manage own favorites" ON favorites FOR ALL 
  USING (auth.uid() = userId);

-- Politiques pour les avis
CREATE POLICY "Public can view reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "Users can insert reviews" ON reviews FOR INSERT WITH CHECK (auth.uid() = userId);

-- ===========================================
-- FUNCTION pour mettre à jour updated_at
-- ===========================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reservations_updated_at BEFORE UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- Données de test
-- ===========================================

-- Insert test user (password: test123)
INSERT INTO users (id, email, password, firstName, lastName, accountType) VALUES
  ('00000000-0000-0000-0000-000000000001', 'test@ciimmo.com', '$2a$10$abcdefghijklmnopqrstuv', 'Test', 'User', 'locataire'),
  ('00000000-0000-0000-0000-000000000002', 'owner@ciimmo.com', '$2a$10$abcdefghijklmnopqrstuv', 'Jean', 'Dupont', 'proprietaire')
ON CONFLICT (email) DO NOTHING;

-- Insert test properties
INSERT INTO properties (id, ownerId, title, description, type, price, city, bedrooms, bathrooms, area) VALUES
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000002', 'Appartement moderne à Cocody', 'Superbe appartement 3 pièces avec balcon', 'appartement', 450000, 'Abidjan', 2, 1, 75),
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000002', 'Villa de luxe à Bingerville', 'Grande villa avec piscine et jardin', 'villa', 1500000, 'Abidjan', 5, 3, 350)
ON CONFLICT (id) DO NOTHING;

SELECT 'Tables créées avec succès!' as result;
