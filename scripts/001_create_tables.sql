-- WasteLess AI Database Schema
-- Creates tables for restaurants, shelters, food donations, and AI-generated distribution plans

-- Restaurants table
CREATE TABLE IF NOT EXISTS restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  contact_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shelters table
CREATE TABLE IF NOT EXISTS shelters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  capacity INTEGER NOT NULL,
  current_occupancy INTEGER DEFAULT 0,
  food_supply_days NUMERIC(3,1) DEFAULT 0,
  avg_meals_per_day INTEGER DEFAULT 0,
  contact_phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Food donations table
CREATE TABLE IF NOT EXISTS donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  food_type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  pickup_radius_km NUMERIC(4,1) NOT NULL,
  expiration_time TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Distribution plans (AI-generated)
CREATE TABLE IF NOT EXISTS distribution_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID REFERENCES donations(id) ON DELETE CASCADE,
  shelter_id UUID REFERENCES shelters(id) ON DELETE CASCADE,
  allocated_quantity INTEGER NOT NULL,
  priority_score NUMERIC(3,2),
  reasoning TEXT,
  status TEXT DEFAULT 'planned',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_restaurant ON donations(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_distribution_plans_donation ON distribution_plans(donation_id);
CREATE INDEX IF NOT EXISTS idx_distribution_plans_shelter ON distribution_plans(shelter_id);
