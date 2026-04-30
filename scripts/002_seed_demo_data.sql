-- WasteLess AI Demo Seed Data
-- SF Bay Area restaurants and shelters for presentation mode

-- Clear existing demo data
DELETE FROM distribution_plans;
DELETE FROM donations;
DELETE FROM shelters;
DELETE FROM restaurants;

-- Insert demo restaurants (SF Bay Area)
INSERT INTO restaurants (id, name, address, latitude, longitude, contact_phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Golden Gate Bistro', '123 Market St, San Francisco, CA', 37.7749, -122.4194, '(415) 555-0101'),
  ('22222222-2222-2222-2222-222222222222', 'Mission Street Kitchen', '456 Mission St, San Francisco, CA', 37.7879, -122.4074, '(415) 555-0102'),
  ('33333333-3333-3333-3333-333333333333', 'Bay View Cafe', '789 Embarcadero, San Francisco, CA', 37.7955, -122.3937, '(415) 555-0103');

-- Insert demo shelters with varying supply levels
INSERT INTO shelters (id, name, address, latitude, longitude, capacity, current_occupancy, food_supply_days, avg_meals_per_day, contact_phone) VALUES
  -- Critical need - less than 1 day of food
  ('aaaa1111-1111-1111-1111-111111111111', 'Hope Community Center', '100 Folsom St, San Francisco, CA', 37.7879, -122.3934, 150, 120, 0.5, 360, '(415) 555-0201'),
  
  -- Low supply - 1-2 days
  ('bbbb2222-2222-2222-2222-222222222222', 'Tenderloin Family Shelter', '200 Turk St, San Francisco, CA', 37.7829, -122.4134, 80, 65, 1.5, 195, '(415) 555-0202'),
  
  -- Moderate supply - 3-4 days
  ('cccc3333-3333-3333-3333-333333333333', 'South Beach Haven', '300 Brannan St, San Francisco, CA', 37.7819, -122.3914, 100, 75, 3.5, 225, '(415) 555-0203'),
  
  -- Good supply - 5+ days
  ('dddd4444-4444-4444-4444-444444444444', 'Marina District Shelter', '400 Chestnut St, San Francisco, CA', 37.8049, -122.4374, 60, 40, 6.0, 120, '(415) 555-0204'),
  
  -- Moderate supply - different area
  ('eeee5555-5555-5555-5555-555555555555', 'Bayview Community Services', '500 Third St, San Francisco, CA', 37.7719, -122.3894, 120, 95, 2.5, 285, '(415) 555-0205');

-- Insert a sample pending donation for demo
INSERT INTO donations (id, restaurant_id, food_type, quantity, pickup_radius_km, expiration_time, status) VALUES
  ('d1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Prepared meals (pasta, salads)', 150, 5.0, NOW() + INTERVAL '6 hours', 'pending');
