-- 1-QISM. JADVALLAR
-- Har bir jadval bitta narsani saqlaydi, takror ma'lumot yo'q (3NF).

CREATE TABLE janr (
  id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom  VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE film (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom         VARCHAR(120) NOT NULL,
  yil         INT NOT NULL CHECK (yil BETWEEN 1900 AND 2100),
  davomiylik  INT NOT NULL CHECK (davomiylik > 0),              -- minut
  yosh        INT NOT NULL DEFAULT 0 CHECK (yosh IN (0, 6, 12, 16, 18)),
  reyting     NUMERIC(3,1) CHECK (reyting BETWEEN 0 AND 10),
  davlat      VARCHAR(40)
);

-- Bitta filmning ko'p janri, bitta janrning ko'p filmi bor: oraliq jadval kerak
CREATE TABLE film_janr (
  film_id  INT NOT NULL REFERENCES film(id),
  janr_id  INT NOT NULL REFERENCES janr(id),
  PRIMARY KEY (film_id, janr_id)
);

CREATE TABLE zal (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom           VARCHAR(40) NOT NULL UNIQUE,
  qatorlar      INT NOT NULL CHECK (qatorlar BETWEEN 1 AND 26),
  qatorda_orin  INT NOT NULL CHECK (qatorda_orin > 0)
);

CREATE TABLE orindiq (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  zal_id  INT NOT NULL REFERENCES zal(id),
  qator   CHAR(1) NOT NULL,
  raqam   INT NOT NULL CHECK (raqam > 0),
  turi    VARCHAR(10) NOT NULL DEFAULT 'oddiy' CHECK (turi IN ('oddiy', 'VIP')),
  UNIQUE (zal_id, qator, raqam)
);

CREATE TABLE seans (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  film_id     INT NOT NULL REFERENCES film(id),
  zal_id      INT NOT NULL REFERENCES zal(id),
  boshlanish  TIMESTAMP NOT NULL,
  narx        NUMERIC(10,2) NOT NULL CHECK (narx > 0)
);

CREATE TABLE mijoz (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ism       VARCHAR(100) NOT NULL,
  telefon   VARCHAR(20) UNIQUE,
  tugilgan  DATE NOT NULL
);

CREATE TABLE xodim (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ism           VARCHAR(100) NOT NULL,
  lavozim       VARCHAR(40) NOT NULL,
  maosh         NUMERIC(12,2) NOT NULL CHECK (maosh > 0),
  ishga_kirgan  DATE NOT NULL
);

CREATE TABLE chipta (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seans_id    INT NOT NULL REFERENCES seans(id),
  orindiq_id  INT NOT NULL REFERENCES orindiq(id),
  mijoz_id    INT NOT NULL REFERENCES mijoz(id),
  xodim_id    INT NOT NULL REFERENCES xodim(id),
  narx        NUMERIC(10,2) NOT NULL CHECK (narx > 0),
  vaqt        TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP,
  tolov       VARCHAR(10) NOT NULL CHECK (tolov IN ('naqd', 'karta', 'onlayn')),
  holat       VARCHAR(10) NOT NULL DEFAULT 'sotilgan' CHECK (holat IN ('sotilgan', 'bekor'))
);

-- Seans narxi o'zgarsa, eskisi shu yerda qoladi
CREATE TABLE narx_tarixi (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seans_id  INT NOT NULL REFERENCES seans(id),
  eski      NUMERIC(10,2) NOT NULL,
  yangi     NUMERIC(10,2) NOT NULL,
  vaqt      TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP
);

-- Jadvalni keyin o'zgartirish: har filmda har xil bo'ladigan ma'lumot uchun JSON ustun
ALTER TABLE film ADD COLUMN malumot JSONB NOT NULL DEFAULT '{}';

-- Bitta seansda bitta o'rindiq faqat bir marta sotiladi (bekor qilingani hisobga kirmaydi)
CREATE UNIQUE INDEX bitta_orin ON chipta (seans_id, orindiq_id) WHERE holat = 'sotilgan';

-- Tez-tez qidiriladigan ustunlar
CREATE INDEX seans_vaqti  ON seans (boshlanish);
CREATE INDEX chipta_mijoz ON chipta (mijoz_id);

-- 2-QISM. FUNKSIYA, TRIGGER VA KO'RINISHLAR

-- Chipta sotish: hamma tekshiruv bitta joyda
CREATE FUNCTION chipta_sot(p_seans INT, p_qator TEXT, p_raqam INT, p_mijoz INT, p_xodim INT, p_tolov TEXT)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
  s      RECORD;
  v_orin INT;
  v_yosh INT;
  v_id   INT;
BEGIN
  SELECT se.zal_id, se.boshlanish, se.narx, f.yosh INTO s
  FROM seans se JOIN film f ON f.id = se.film_id
  WHERE se.id = p_seans;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bunday seans yo''q'; END IF;
  IF s.boshlanish <= LOCALTIMESTAMP THEN RAISE EXCEPTION 'Seans boshlanib bo''lgan'; END IF;

  SELECT id INTO v_orin FROM orindiq
  WHERE zal_id = s.zal_id AND qator = p_qator AND raqam = p_raqam;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bu zalda % o''rindiq yo''q', p_qator || p_raqam; END IF;

  SELECT EXTRACT(YEAR FROM AGE(s.boshlanish, tugilgan)) INTO v_yosh FROM mijoz WHERE id = p_mijoz;
  IF v_yosh < s.yosh THEN
    RAISE EXCEPTION 'Film %+, mijoz esa % yoshda', s.yosh, v_yosh;
  END IF;

  INSERT INTO chipta (seans_id, orindiq_id, mijoz_id, xodim_id, narx, tolov)
  VALUES (p_seans, v_orin, p_mijoz, p_xodim, s.narx, p_tolov)
  RETURNING id INTO v_id;
  RETURN v_id;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION '% o''rindiq allaqachon sotilgan', p_qator || p_raqam;
END $$;

-- Trigger 1: bitta zalda ikki seans ustma-ust tushmasin (orada 15 minut tozalash)
CREATE FUNCTION zal_bandmi() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_min INT;
BEGIN
  SELECT davomiylik + 15 INTO v_min FROM film WHERE id = NEW.film_id;
  IF EXISTS (
    SELECT 1 FROM seans s JOIN film f ON f.id = s.film_id
    WHERE s.zal_id = NEW.zal_id AND s.id <> NEW.id
      AND s.boshlanish < NEW.boshlanish + v_min * INTERVAL '1 minute'
      AND NEW.boshlanish < s.boshlanish + (f.davomiylik + 15) * INTERVAL '1 minute')
  THEN RAISE EXCEPTION 'Bu vaqtda zal band'; END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER seans_tekshir BEFORE INSERT OR UPDATE OF film_id, zal_id, boshlanish ON seans
FOR EACH ROW EXECUTE FUNCTION zal_bandmi();

-- Trigger 2: narx o'zgarsa, tarixga yoziladi
CREATE FUNCTION narxni_yoz() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO narx_tarixi (seans_id, eski, yangi) VALUES (NEW.id, OLD.narx, NEW.narx);
  RETURN NEW;
END $$;

CREATE TRIGGER narx_ozgardi AFTER UPDATE OF narx ON seans
FOR EACH ROW WHEN (OLD.narx IS DISTINCT FROM NEW.narx) EXECUTE FUNCTION narxni_yoz();

-- Ko'rinish: seanslar jadvali, sotilgan va bo'sh o'rinlar bilan
CREATE VIEW v_seans AS
SELECT s.id, f.nom AS film, f.yosh, z.nom AS zal, s.boshlanish, s.narx,
       COUNT(c.id) AS sotilgan,
       z.qatorlar * z.qatorda_orin - COUNT(c.id) AS bosh
FROM seans s
JOIN film f ON f.id = s.film_id
JOIN zal z  ON z.id = s.zal_id
LEFT JOIN chipta c ON c.seans_id = s.id AND c.holat = 'sotilgan'
GROUP BY s.id, f.nom, f.yosh, z.nom, z.qatorlar, z.qatorda_orin;

-- Ko'rinish: chipta cheki
CREATE VIEW v_chek AS
SELECT c.id, f.nom AS film, z.nom AS zal, s.boshlanish, o.qator || o.raqam AS orin,
       m.ism AS mijoz, x.ism AS kassir, c.narx, c.tolov, c.holat
FROM chipta c
JOIN seans s   ON s.id = c.seans_id
JOIN film f    ON f.id = s.film_id
JOIN zal z     ON z.id = s.zal_id
JOIN orindiq o ON o.id = c.orindiq_id
JOIN mijoz m   ON m.id = c.mijoz_id
JOIN xodim x   ON x.id = c.xodim_id;

-- 3-QISM. NAMUNA MA'LUMOTLAR (mijoz va xodimlar o'ylab topilgan)

INSERT INTO janr (nom) VALUES
  ('Jangari'), ('Komediya'), ('Drama'), ('Fantastika'), ('Qo''rqinchli'), ('Multfilm'),
  ('Romantika'), ('Triller'), ('Tarixiy'), ('Oilaviy'), ('Jinoyat');

INSERT INTO film (nom, yil, davomiylik, yosh, reyting, davlat, malumot) VALUES
  ('Inception',         2010, 148, 12, 8.8, 'AQSh',     '{"rejissyor": "Christopher Nolan", "tillar": ["o''zbek", "ingliz"], "format": "IMAX"}'),
  ('The Dark Knight',   2008, 152, 16, 9.0, 'AQSh',     '{"rejissyor": "Christopher Nolan", "tillar": ["ingliz"], "format": "IMAX"}'),
  ('Interstellar',      2014, 169, 12, 8.7, 'AQSh',     '{"rejissyor": "Christopher Nolan", "tillar": ["o''zbek", "rus"], "format": "IMAX"}'),
  ('Titanic',           1997, 195, 12, 7.9, 'AQSh',     '{"rejissyor": "James Cameron", "tillar": ["o''zbek", "rus"], "format": "3D"}'),
  ('The Lion King',     1994,  88,  0, 8.5, 'AQSh',     '{"tillar": ["o''zbek"]}'),
  ('Toy Story',         1995,  81,  0, 8.3, 'AQSh',     '{"rejissyor": "John Lasseter", "tillar": ["o''zbek", "rus"]}'),
  ('Avengers: Endgame', 2019, 181, 12, 8.4, 'AQSh',     '{"tillar": ["o''zbek", "rus", "ingliz"], "format": "3D"}'),
  ('The Conjuring',     2013, 112, 18, 7.5, 'AQSh',     '{"rejissyor": "James Wan", "tillar": ["rus"]}'),
  ('Home Alone',        1990, 103,  6, 7.7, 'AQSh',     '{"rejissyor": "Chris Columbus", "tillar": ["o''zbek"]}'),
  ('Gladiator',         2000, 155, 16, 8.5, 'AQSh',     '{"rejissyor": "Ridley Scott", "tillar": ["o''zbek", "rus"]}'),
  ('Forrest Gump',      1994, 142, 12, 8.8, 'AQSh',     '{"rejissyor": "Robert Zemeckis", "tillar": ["rus"]}'),
  ('Shrek',             2001,  90,  0, 7.9, 'AQSh',     '{"tillar": ["o''zbek", "rus"]}'),
  ('Joker',             2019, 122, 18, 8.4, 'AQSh',     '{"rejissyor": "Todd Phillips", "tillar": ["ingliz", "rus"]}'),
  ('Spirited Away',     2001, 125,  6, 8.6, 'Yaponiya', '{"rejissyor": "Hayao Miyazaki", "tillar": ["o''zbek"]}'),
  ('Coco',              2017, 105,  0, 8.4, 'AQSh',     '{"rejissyor": "Lee Unkrich", "tillar": ["o''zbek", "rus"], "format": "3D"}');

INSERT INTO film_janr (film_id, janr_id) VALUES
  (1,1),(1,4),(1,8), (2,1),(2,3),(2,11), (3,3),(3,4), (4,3),(4,7), (5,6),(5,10),
  (6,2),(6,6),(6,10), (7,1),(7,4), (8,5),(8,8), (9,2),(9,10), (10,1),(10,3),(10,9),
  (11,2),(11,3),(11,7), (12,2),(12,6),(12,10), (13,3),(13,8),(13,11), (14,4),(14,6), (15,6),(15,10);

INSERT INTO zal (nom, qatorlar, qatorda_orin) VALUES
  ('Katta zal', 6, 10), ('VIP zal', 3, 8), ('3-zal', 5, 10), ('Bolalar zali', 4, 8);

-- O'rindiqlar zal o'lchamiga qarab o'zi yaraladi: A1, A2, ...
INSERT INTO orindiq (zal_id, qator, raqam, turi)
SELECT z.id, CHR(64 + q), r, CASE WHEN z.nom = 'VIP zal' THEN 'VIP' ELSE 'oddiy' END
FROM zal z, GENERATE_SERIES(1, z.qatorlar) AS q, GENERATE_SERIES(1, z.qatorda_orin) AS r
ORDER BY z.id, q, r;

INSERT INTO mijoz (ism, telefon, tugilgan) VALUES
  ('Aliyev Jasur',       '+998900000001', '2001-04-12'),
  ('Karimova Dilnoza',   '+998900000002', '1998-09-03'),
  ('Rahimov Bobur',      '+998900000003', '2003-01-25'),
  ('Sodiqova Malika',    '+998900000004', '2000-06-18'),
  ('Tursunov Sardor',    '+998900000005', '1995-11-30'),
  ('Yusupova Nodira',    '+998900000006', '2002-02-14'),
  ('Ergashev Otabek',    '+998900000007', '1999-07-07'),
  ('Abdullayeva Zilola', '+998900000008', '2004-12-01'),
  ('Nazarov Shoxrux',    '+998900000009', '1997-03-21'),
  ('Qodirova Madina',    '+998900000010', '2005-08-09'),
  ('Hasanov Akmal',      '+998900000011', '1993-10-10'),
  ('Ismoilova Gulnora',  '+998900000012', '1990-05-05'),
  ('Olimov Temur',       NULL,            CURRENT_DATE - INTERVAL '14 years 100 days');  -- yosh tekshiruvi uchun

INSERT INTO xodim (ism, lavozim, maosh, ishga_kirgan) VALUES
  ('Mirzayev Anvar',   'Direktor',  9000000, '2018-03-01'),
  ('Xolmatova Shaxlo', 'Kassir',    3500000, '2021-06-15'),
  ('Ortiqov Dilshod',  'Kassir',    3500000, '2022-01-10'),
  ('Botirova Sevara',  'Menejer',   5500000, '2020-05-18'),
  ('Normatov Umid',    'Kontroler', 3000000, '2022-09-05'),
  ('Jo''rayev Eldor',  'Kassir',    3300000, '2024-04-01');

-- Seanslar bugungi kunga nisbatan: 2 kun oldindan 3 kun keyingacha
INSERT INTO seans (film_id, zal_id, boshlanish, narx)
SELECT v.film, v.zal, CURRENT_DATE + v.kun + v.soat::TIME, v.narx
FROM (VALUES
  (1,  -2, 1, '18:00', 45000), (2,  -2, 1, '21:00', 50000), (5,  -2, 4, '14:00', 30000),
  (4,  -1, 2, '19:00', 80000), (6,  -1, 4, '12:00', 30000), (8,  -1, 3, '22:00', 45000),
  (3,  -1, 1, '20:00', 55000), (15,  0, 4, '12:00', 30000), (11,  0, 3, '17:00', 45000),
  (7,   1, 1, '19:00', 55000), (13,  1, 3, '21:00', 50000), (3,   1, 2, '20:00', 85000),
  (9,   1, 4, '13:00', 30000), (10,  2, 1, '18:30', 50000), (12,  2, 4, '11:00', 30000),
  (1,   2, 2, '20:00', 85000), (8,   3, 3, '22:00', 45000), (14,  3, 4, '15:00', 35000)
) AS v(film, kun, zal, soat, narx);

-- Sotilgan chiptalar: qaysi o'rin band bo'lishi formula bilan tanlanadi, har safar bir xil chiqadi
INSERT INTO chipta (seans_id, orindiq_id, mijoz_id, xodim_id, narx, vaqt, tolov)
SELECT s.id, o.id,
       1 + (s.id * 5 + o.id * 7) % 12,
       (ARRAY[2, 3, 2, 6])[1 + (s.id + o.raqam) % 4],
       s.narx,
       s.boshlanish - INTERVAL '4 days' - (o.id % 48) * INTERVAL '1 hour',
       (ARRAY['karta', 'naqd', 'karta', 'onlayn', 'karta'])[1 + (s.id + o.id) % 5]
FROM seans s
JOIN orindiq o ON o.zal_id = s.zal_id
WHERE (s.id * 37 + o.id * 61) % 100 < 25 + (s.id * 13) % 40
  AND s.id <> 18                      -- 18-seansga hali chipta sotilmagan
ORDER BY s.id, o.id;

UPDATE chipta SET holat = 'bekor' WHERE id % 29 = 0;

-- 4-QISM. ADMINISTRATORLASH: kim nima qila oladi

CREATE ROLE kassir;
CREATE ROLE direktor;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO kassir, direktor;
REVOKE SELECT ON xodim FROM kassir;                       -- kassir maoshlarni ko'rmaydi
GRANT INSERT, UPDATE (holat) ON chipta TO kassir;         -- faqat chipta sotadi va bekor qiladi
GRANT INSERT, UPDATE, DELETE ON film, film_janr, janr, seans, narx_tarixi TO direktor;

-- Zaxira nusxa (terminalda):   pg_dump -U postgres -d kinoteatr -f zaxira.sql
-- Nusxani tiklash:             psql -U postgres -d yangi_baza -f zaxira.sql
