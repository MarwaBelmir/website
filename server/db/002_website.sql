-- Additions the website needs on top of the original schema.

-- The mobile app has one user per phone, so properties.is_favorite is enough there.
-- On the website every account keeps its own favourites.
CREATE TABLE IF NOT EXISTS favorites (
  user_id INT NOT NULL,
  property_id VARCHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The original export carries hashes that do not match the app's own test passwords
-- (owner123 / tenant123). Only those exact wrong hashes are replaced.
UPDATE users SET password = SHA2('owner123', 256)
 WHERE id = 2 AND password = '43a040042c72654c8f11f377e5b64c676084e18b5df093b46489a3998d687b6f';
UPDATE users SET password = SHA2('tenant123', 256)
 WHERE id = 3 AND password = '7a37b85c8918eac19a9089c0fa5a2ab4dce3f90528dcdeec108b23ddf3607b99';

-- Texts and links the mobile app ships for the five Ouedkniss listings.
UPDATE properties SET
  description = 'فيلا في الطابق الأرضي بمساحة 177 متر مربع بحي البدر بشار. مكتملة وتتوفر على جميع الخدمات الأساسية: الماء، الغاز، الكهرباء، خزان ماء، تدفئة مركزية، مكيف هواء وحديقة.',
  location_url = 'https://www.google.com/maps/search/?api=1&query=Hay+El+Badr+Bechar+Algeria'
 WHERE id = 'ok_d58691523' AND description IS NULL;
UPDATE properties SET
  description = 'شقة عصرية مجهزة بالكامل في الطابق الأول بمساحة 100 متر مربع، مكونة من 3 غرف (F3). تتوفر على حديقة، مرآب للسيارات، كاميرات مراقبة، كهرباء وغاز وماء.',
  location_url = 'https://www.google.com/maps/search/?api=1&query=Bechar+Centre+Algeria'
 WHERE id = 'ok_d41797936' AND description IS NULL;
UPDATE properties SET
  description = 'شقة F2 نظيفة ومؤثثة في الطابق الأول بترقية عقارية قرب محطة سوغرال ومسجد الهدى. مجهزة بغسالة أوتوماتيكية، مكيف، ثلاجة، سخان ماء، تلفاز 43 بوصة وموقد، مع توفر الماء 24/24.',
  location_url = 'https://www.google.com/maps/search/?api=1&query=Hay+El+Fateh+Bechar+Algeria'
 WHERE id = 'ok_d50332948' AND description IS NULL;
UPDATE properties SET
  description = 'شقة F3 للكراء الشهري في حي واكدة ببلدية بشار، تتوفر على التوصيلات الأساسية من غاز وماء وكهرباء.',
  location_url = 'https://www.google.com/maps/search/?api=1&query=Ouakda+Bechar+Algeria'
 WHERE id = 'ok_d32423729' AND description IS NULL;
UPDATE properties SET
  description = 'شقة F3 في ترقية عقارية بوسط مدينة تاغيت بجانب فندق الساورة، موقع هادئ ومناسب للعائلات والزوار.',
  location_url = 'https://www.google.com/maps/search/?api=1&query=Taghit+Bechar+Algeria',
  images = JSON_ARRAY('https://cdn7.ouedkniss.com/1600/medias/announcements/images/yrYJzW/mfjlUIgxt0SK0X0ilHUDQuenjJAtkxiAQAjU8lUb.jpg')
 WHERE id = 'ok_d58445694' AND description IS NULL;
