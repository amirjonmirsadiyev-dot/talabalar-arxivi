/* =====================================================================
   MA'LUMOTLAR BAZASI FANIDAN INDIVIDUAL LOYIHA
   Mavzu: 20 - Kinoteatr chiptalarini sotish tizimi
   Muhit: PostgreSQL
   ---------------------------------------------------------------------
   Loyiha maqsadi:
   Kinoteatrdagi filmlar (janrlar bo'yicha), zallar, o'rindiqlar,
   seanslar, mijozlar va sotilgan chiptalarni yagona bazada yuritish,
   hamda band/bo'sh o'rindiqlar, daromad va mashhur filmlar bo'yicha
   hisobot olish.

   Foydalanuvchilar: kassir, menejer, direktor, tomoshabin (mijoz).

   ER-DIAGRAMMA (matn ko'rinishida):

     genres  1 ----< movie_genres >---- 1  movies      (ko'pga-ko'p: film <-> janr)
                                              |
                                              1
                                              |
     halls 1 ----< seats                      ^
       |                  \                   |
       1                   \              sessions  (seanslar)
       |                    \                 |
       ^                     \                1
     sessions (hall_id)       \               |
                               \              ^
                                '-----1---< tickets >---1--- customers
                                              |
                                              1
                                              |
                                          employees (chiptani sotgan kassir)

   Bog'lanishlar:
     movies.movie_id        -> movie_genres.movie_id, sessions.movie_id
     genres.genre_id        -> movie_genres.genre_id
     halls.hall_id          -> seats.hall_id, sessions.hall_id
     sessions.session_id    -> tickets.session_id
     seats.seat_id          -> tickets.seat_id
     customers.customer_id  -> tickets.customer_id
     employees.employee_id  -> tickets.employee_id
   ===================================================================== */


/* =====================================================================
   3-BOSQICH. CREATE DATABASE
   (psql da bajariladi. DB Fiddle ishlatilsa, bu qismni o'tkazib yuboring)
   ===================================================================== */
-- CREATE DATABASE kinoteatr_db;   (pgAdmin da baza qo‘lda yaratilgan, shuning uchun o‘chirib qo‘yilgan)
-- Yaratilgan bazaga ulanish (psql buyrug'i):
-- \c kinoteatr_db


/* =====================================================================
   4-5-BOSQICH. CREATE TABLE, PRIMARY KEY, FOREIGN KEY, cheklovlar
   ===================================================================== */

-- 1) Janrlar
CREATE TABLE genres (
    genre_id   SERIAL PRIMARY KEY,
    genre_name VARCHAR(40) NOT NULL UNIQUE
);

-- 2) Filmlar
CREATE TABLE movies (
    movie_id     SERIAL PRIMARY KEY,
    title        VARCHAR(120) NOT NULL,
    release_year INTEGER NOT NULL CHECK (release_year BETWEEN 1900 AND 2100),
    duration_min INTEGER NOT NULL CHECK (duration_min > 0),
    age_limit    INTEGER NOT NULL DEFAULT 0 CHECK (age_limit IN (0, 6, 12, 16, 18)),
    rating       NUMERIC(3,1) CHECK (rating BETWEEN 0 AND 10),
    country      VARCHAR(40)
);

-- 3) Film va janr bog'lanishi (bitta film bir nechta janrga tegishli bo'lishi mumkin)
CREATE TABLE movie_genres (
    movie_id INTEGER NOT NULL,
    genre_id INTEGER NOT NULL,
    PRIMARY KEY (movie_id, genre_id),
    FOREIGN KEY (movie_id) REFERENCES movies(movie_id),
    FOREIGN KEY (genre_id) REFERENCES genres(genre_id)
);

-- 4) Zallar
CREATE TABLE halls (
    hall_id       SERIAL PRIMARY KEY,
    hall_name     VARCHAR(40) NOT NULL UNIQUE,
    rows_count    INTEGER NOT NULL CHECK (rows_count > 0),
    seats_per_row INTEGER NOT NULL CHECK (seats_per_row > 0)
);

-- 5) O'rindiqlar
CREATE TABLE seats (
    seat_id     SERIAL PRIMARY KEY,
    hall_id     INTEGER NOT NULL,
    row_label   CHAR(1) NOT NULL,
    seat_number INTEGER NOT NULL CHECK (seat_number > 0),
    seat_type   VARCHAR(10) NOT NULL DEFAULT 'oddiy' CHECK (seat_type IN ('oddiy', 'VIP')),
    UNIQUE (hall_id, row_label, seat_number),
    FOREIGN KEY (hall_id) REFERENCES halls(hall_id)
);

-- 6) Seanslar
CREATE TABLE sessions (
    session_id   SERIAL PRIMARY KEY,
    movie_id     INTEGER NOT NULL,
    hall_id      INTEGER NOT NULL,
    start_time   TIMESTAMP NOT NULL,
    ticket_price NUMERIC(10,2) NOT NULL CHECK (ticket_price > 0),
    FOREIGN KEY (movie_id) REFERENCES movies(movie_id),
    FOREIGN KEY (hall_id)  REFERENCES halls(hall_id)
);

-- 7) Mijozlar
CREATE TABLE customers (
    customer_id SERIAL PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    phone       VARCHAR(20) UNIQUE,
    birth_date  DATE
);

-- 8) Xodimlar
CREATE TABLE employees (
    employee_id SERIAL PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    job_title   VARCHAR(40) NOT NULL,
    salary      NUMERIC(12,2) CHECK (salary > 0),
    hire_date   DATE NOT NULL
);

-- 9) Chiptalar
CREATE TABLE tickets (
    ticket_id     SERIAL PRIMARY KEY,
    session_id    INTEGER NOT NULL,
    seat_id       INTEGER NOT NULL,
    customer_id   INTEGER NOT NULL,
    employee_id   INTEGER NOT NULL,
    price         NUMERIC(10,2) NOT NULL CHECK (price > 0),
    purchase_date TIMESTAMP NOT NULL DEFAULT NOW(),
    payment_type  VARCHAR(10) NOT NULL CHECK (payment_type IN ('naqd', 'karta', 'onlayn')),
    status        VARCHAR(20) NOT NULL DEFAULT 'sotilgan'
                  CHECK (status IN ('sotilgan', 'bekor qilingan')),
    FOREIGN KEY (session_id)  REFERENCES sessions(session_id),
    FOREIGN KEY (seat_id)     REFERENCES seats(seat_id),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

-- Bitta seansda bitta o'rindiq faqat bir marta sotilishi mumkin
-- (bekor qilingan chipta o'rindiqni band qilmaydi, shuning uchun qisman UNIQUE indeks)
CREATE UNIQUE INDEX uq_active_seat
    ON tickets (session_id, seat_id)
    WHERE status = 'sotilgan';


/* =====================================================================
   6-BOSQICH. INSERT INTO (namunaviy ma'lumotlar)
   ===================================================================== */

INSERT INTO genres (genre_name) VALUES
('Jangari'), ('Komediya'), ('Drama'), ('Fantastika'), ('Qo''rqinchli'),
('Multfilm'), ('Romantika'), ('Triller'), ('Tarixiy'), ('Oilaviy'), ('Jinoyat');

INSERT INTO movies (title, release_year, duration_min, age_limit, rating, country) VALUES
('Inception',                 2010, 148, 12, 8.8, 'AQSh'),
('The Dark Knight',           2008, 152, 16, 9.0, 'AQSh'),
('Interstellar',              2014, 169, 12, 8.7, 'AQSh'),
('Titanic',                   1997, 195, 12, 7.9, 'AQSh'),
('The Lion King',             1994,  88,  0, 8.5, 'AQSh'),
('Toy Story',                 1995,  81,  0, 8.3, 'AQSh'),
('Avengers: Endgame',         2019, 181, 12, 8.4, 'AQSh'),
('The Conjuring',             2013, 112, 18, 7.5, 'AQSh'),
('Home Alone',                1990, 103,  6, 7.7, 'AQSh'),
('Gladiator',                 2000, 155, 16, 8.5, 'AQSh'),
('Forrest Gump',              1994, 142, 12, 8.8, 'AQSh'),
('Shrek',                     2001,  90,  0, 7.9, 'AQSh'),
('Joker',                     2019, 122, 18, 8.4, 'AQSh'),
('Spirited Away',             2001, 125,  6, 8.6, 'Yaponiya'),
('Mission: Impossible - Fallout', 2018, 147, 12, 7.7, 'AQSh');

-- Film <-> janr bog'lanishlari (genre_id: 1 Jangari, 2 Komediya, 3 Drama,
-- 4 Fantastika, 5 Qo'rqinchli, 6 Multfilm, 7 Romantika, 8 Triller,
-- 9 Tarixiy, 10 Oilaviy, 11 Jinoyat)
INSERT INTO movie_genres (movie_id, genre_id) VALUES
(1, 4), (1, 8), (1, 1),
(2, 1), (2, 11), (2, 3),
(3, 4), (3, 3),
(4, 7), (4, 3),
(5, 6), (5, 10),
(6, 6), (6, 2), (6, 10),
(7, 1), (7, 4),
(8, 5), (8, 8),
(9, 2), (9, 10),
(10, 1), (10, 9), (10, 3),
(11, 3), (11, 7), (11, 2),
(12, 6), (12, 2), (12, 10),
(13, 3), (13, 8), (13, 11),
(14, 6), (14, 4),
(15, 1), (15, 8);

INSERT INTO halls (hall_name, rows_count, seats_per_row) VALUES
('Katta zal',    6, 10),   -- 60 o'rin
('VIP zal',      3,  8),   -- 24 o'rin
('3-zal',        5, 10),   -- 50 o'rin
('Bolalar zali', 4,  8);   -- 32 o'rin

-- O'rindiqlarni zal o'lchamiga qarab avtomatik yaratamiz (A1, A2, ... )
INSERT INTO seats (hall_id, row_label, seat_number, seat_type)
SELECT h.hall_id,
       CHR(64 + r),
       n,
       CASE WHEN h.hall_name = 'VIP zal' THEN 'VIP' ELSE 'oddiy' END
FROM halls h,
     GENERATE_SERIES(1, h.rows_count) AS r,
     GENERATE_SERIES(1, h.seats_per_row) AS n;

INSERT INTO customers (full_name, phone, birth_date) VALUES
('Aliyev Jasur',       '+998901111111', '2001-04-12'),
('Karimova Dilnoza',   '+998902222222', '1998-09-03'),
('Rahimov Bobur',      '+998903333333', '2003-01-25'),
('Sodiqova Malika',    '+998904444444', '2000-06-18'),
('Tursunov Sardor',    '+998905555555', '1995-11-30'),
('Yusupova Nodira',    '+998906666666', '2002-02-14'),
('Ergashev Otabek',    '+998907777777', '1999-07-07'),
('Abdullayeva Zilola', '+998908888888', '2004-12-01'),
('Nazarov Shoxrux',    '+998909999999', '1997-03-21'),
('Qodirova Madina',    '+998911234567', '2005-08-09'),
('Hasanov Akmal',      '+998912345678', '1993-10-10'),
('Ismoilova Gulnora',  '+998913456789', '1990-05-05');

INSERT INTO employees (full_name, job_title, salary, hire_date) VALUES
('Mirzayev Anvar',    'Direktor',  9000000, '2018-03-01'),
('Xolmatova Shaxlo',  'Kassir',    3500000, '2021-06-15'),
('Ortiqov Dilshod',   'Kassir',    3500000, '2022-01-10'),
('Botirova Sevara',   'Menejer',   5500000, '2020-05-18'),
('Normatov Umid',     'Kontroler', 3000000, '2022-09-05'),
('Jo''rayev Eldor',   'Kassir',    3500000, '2024-04-01'),
('Saidov Javlon',     'Operator',  4200000, '2019-11-11'),
('Qosimova Feruza',   'Tozalovchi',2500000, '2023-02-20');

-- Seanslar: sana bugungi kunga nisbatan (o'tgan va kelgusi kunlar aralash)
INSERT INTO sessions (movie_id, hall_id, start_time, ticket_price) VALUES
(1,  1, (CURRENT_DATE - 3) + TIME '18:00', 45000),
(5,  4, (CURRENT_DATE - 3) + TIME '14:00', 30000),
(2,  1, (CURRENT_DATE - 2) + TIME '20:30', 50000),
(4,  2, (CURRENT_DATE - 2) + TIME '19:00', 80000),
(8,  3, (CURRENT_DATE - 1) + TIME '22:00', 45000),
(6,  4, (CURRENT_DATE - 1) + TIME '12:00', 30000),
(7,  1,  CURRENT_DATE      + TIME '19:00', 55000),
(13, 3,  CURRENT_DATE      + TIME '21:00', 50000),
(3,  2, (CURRENT_DATE + 1) + TIME '20:00', 85000),
(9,  4, (CURRENT_DATE + 1) + TIME '13:00', 30000),
(10, 1, (CURRENT_DATE + 1) + TIME '18:30', 50000),
(11, 3, (CURRENT_DATE + 2) + TIME '17:00', 45000),
(12, 4, (CURRENT_DATE + 2) + TIME '11:00', 30000),
(15, 1, (CURRENT_DATE + 2) + TIME '21:00', 55000),
(14, 4, (CURRENT_DATE + 3) + TIME '15:00', 35000);

-- Chiptalar: o'rindiq (qator + raqam) bo'yicha seans zalidan topiladi, narx seansdan olinadi
INSERT INTO tickets (session_id, seat_id, customer_id, employee_id, price, purchase_date, payment_type)
SELECT v.session_id, st.seat_id, v.customer_id, v.employee_id,
       se.ticket_price, se.start_time - INTERVAL '1 day', v.payment_type
FROM (VALUES
    (1,  'A', 5, 1,  2, 'karta'),
    (1,  'A', 6, 1,  2, 'karta'),
    (1,  'C', 3, 2,  3, 'naqd'),
    (1,  'D', 7, 3,  2, 'onlayn'),
    (1,  'F', 1, 4,  3, 'karta'),
    (2,  'A', 1, 5,  2, 'naqd'),
    (2,  'A', 2, 5,  2, 'naqd'),
    (2,  'B', 4, 6,  3, 'karta'),
    (3,  'B', 5, 7,  2, 'karta'),
    (3,  'B', 6, 8,  2, 'karta'),
    (3,  'E', 5, 9,  3, 'onlayn'),
    (3,  'E', 6, 9,  3, 'onlayn'),
    (4,  'A', 3, 10, 3, 'karta'),
    (4,  'A', 4, 10, 3, 'karta'),
    (4,  'B', 2, 11, 2, 'karta'),
    (5,  'C', 5, 3,  2, 'naqd'),
    (5,  'C', 6, 12, 3, 'karta'),
    (5,  'D', 2, 1,  2, 'onlayn'),
    (6,  'B', 1, 2,  3, 'naqd'),
    (6,  'B', 2, 2,  3, 'naqd'),
    (6,  'C', 3, 4,  2, 'karta'),
    (7,  'A', 1, 5,  2, 'karta'),
    (7,  'A', 2, 6,  3, 'karta'),
    (7,  'D', 5, 7,  2, 'onlayn'),
    (7,  'D', 6, 8,  2, 'onlayn'),
    (8,  'A', 5, 9,  3, 'naqd'),
    (8,  'B', 3, 3,  2, 'karta'),
    (8,  'E', 1, 11, 3, 'karta'),
    (9,  'C', 4, 1,  2, 'onlayn'),
    (9,  'C', 5, 1,  2, 'onlayn'),
    (10, 'D', 4, 12, 3, 'naqd'),
    (11, 'C', 5, 2,  2, 'karta'),
    (11, 'C', 6, 2,  2, 'karta'),
    (11, 'F', 9, 10, 3, 'onlayn'),
    (12, 'B', 5, 4,  3, 'karta'),
    (14, 'D', 3, 3,  2, 'onlayn'),
    (14, 'D', 4, 3,  2, 'onlayn')
) AS v(session_id, row_label, seat_number, customer_id, employee_id, payment_type)
JOIN sessions se ON se.session_id = v.session_id
JOIN seats st    ON st.hall_id = se.hall_id
                AND st.row_label = v.row_label
                AND st.seat_number = v.seat_number;

-- Tekshiruv
SELECT * FROM genres;
SELECT * FROM movies;
SELECT * FROM movie_genres;
SELECT * FROM halls;
SELECT COUNT(*) AS jami_orindiq FROM seats;
SELECT * FROM sessions;
SELECT * FROM customers;
SELECT * FROM employees;
SELECT * FROM tickets;


/* =====================================================================
   7-BOSQICH. SELECT va WHERE
   ===================================================================== */

-- Barcha filmlar
SELECT * FROM movies;

-- Reytingi 8.5 dan yuqori filmlar
SELECT title, rating FROM movies WHERE rating > 8.5;

-- Bolalar uchun filmlar (yosh cheklovi yo'q)
SELECT title, release_year FROM movies WHERE age_limit = 0;

-- Davomiyligi 2 soatdan (120 min) uzun filmlar
SELECT title, duration_min FROM movies WHERE duration_min > 120;

-- 2010-yildan keyin chiqqan filmlar
SELECT title, release_year FROM movies WHERE release_year >= 2010;

-- Bugungi seanslar
SELECT session_id, movie_id, start_time, ticket_price
FROM sessions
WHERE start_time::date = CURRENT_DATE;

-- Karta orqali sotilgan chiptalar
SELECT ticket_id, session_id, price FROM tickets WHERE payment_type = 'karta';

-- Nomida "The" so'zi bor filmlar
SELECT title FROM movies WHERE title LIKE 'The%';


/* =====================================================================
   8-BOSQICH. UPDATE va DELETE
   (Eslatma: amaldan oldin zaxira nusxa saqlash tavsiya etiladi)
   ===================================================================== */

-- Katta zaldagi barcha seanslar narxini 5 000 so'mga oshirish
UPDATE sessions SET ticket_price = ticket_price + 5000 WHERE hall_id = 1;

-- Chiptani bekor qilish (o'rindiq yana bo'sh hisoblanadi)
UPDATE tickets SET status = 'bekor qilingan' WHERE ticket_id = 8;

-- Kassirlar maoshini 5% oshirish
UPDATE employees SET salary = salary * 1.05 WHERE job_title = 'Kassir';

-- Film reytingini yangilash
UPDATE movies SET rating = 8.6 WHERE title = 'Titanic';

-- DELETE namunasi: avval vaqtinchalik janr qo'shamiz, keyin o'chiramiz
INSERT INTO genres (genre_name) VALUES ('Test janr');
DELETE FROM genres WHERE genre_name = 'Test janr';


/* =====================================================================
   9-BOSQICH. ORDER BY va LIMIT
   ===================================================================== */

-- Filmlar reyting bo'yicha kamayish tartibida
SELECT title, rating FROM movies ORDER BY rating DESC;

-- Eng yuqori reytingli 5 ta film
SELECT title, rating FROM movies ORDER BY rating DESC LIMIT 5;

-- Eng uzun 3 ta film
SELECT title, duration_min FROM movies ORDER BY duration_min DESC LIMIT 3;

-- Seanslar vaqt bo'yicha (eng yaqini birinchi)
SELECT session_id, movie_id, start_time FROM sessions ORDER BY start_time;

-- Mijozlar ismi bo'yicha alifbo tartibida
SELECT full_name, phone FROM customers ORDER BY full_name;


/* =====================================================================
   10-BOSQICH. GROUP BY va HAVING (+ hisoblash funksiyalari)
   ===================================================================== */

-- Har bir yosh cheklovi bo'yicha filmlar soni
SELECT age_limit, COUNT(*) AS filmlar_soni
FROM movies
GROUP BY age_limit
ORDER BY age_limit;

-- To'lov turi bo'yicha sotilgan chiptalar soni va tushum
SELECT payment_type, COUNT(*) AS chiptalar_soni, SUM(price) AS tushum
FROM tickets
WHERE status = 'sotilgan'
GROUP BY payment_type;

-- Kamida 3 ta chipta olgan mijozlar (customer_id bo'yicha)
SELECT customer_id, COUNT(*) AS chiptalar_soni
FROM tickets
WHERE status = 'sotilgan'
GROUP BY customer_id
HAVING COUNT(*) >= 3;

-- Har bir seans bo'yicha sotilgan chiptalar soni, kamida 3 ta sotilganlari
SELECT session_id, COUNT(*) AS sotilgan
FROM tickets
WHERE status = 'sotilgan'
GROUP BY session_id
HAVING COUNT(*) >= 3
ORDER BY sotilgan DESC;

-- COUNT, SUM, AVG, MIN, MAX bir so'rovda
SELECT COUNT(*)              AS filmlar_soni,
       MIN(duration_min)     AS eng_qisqa,
       MAX(duration_min)     AS eng_uzun,
       ROUND(AVG(rating), 2) AS ortacha_reyting
FROM movies;


/* =====================================================================
   11-BOSQICH. JOIN operatorlari (INNER JOIN, LEFT JOIN)
   ===================================================================== */

-- Har bir filmning janrlari (bir qatorda, vergul bilan)
SELECT m.title,
       STRING_AGG(g.genre_name, ', ' ORDER BY g.genre_name) AS janrlar
FROM movies m
INNER JOIN movie_genres mg ON mg.movie_id = m.movie_id
INNER JOIN genres g        ON g.genre_id  = mg.genre_id
GROUP BY m.movie_id, m.title
ORDER BY m.title;

-- Janr bo'yicha filmlar: "Multfilm" janridagi filmlar
SELECT m.title, m.release_year, m.rating
FROM movies m
JOIN movie_genres mg ON mg.movie_id = m.movie_id
JOIN genres g        ON g.genre_id  = mg.genre_id
WHERE g.genre_name = 'Multfilm'
ORDER BY m.rating DESC;

-- Janr bo'yicha filmlar: "Jangari" janri
SELECT m.title, m.release_year, m.rating
FROM movies m
JOIN movie_genres mg ON mg.movie_id = m.movie_id
JOIN genres g        ON g.genre_id  = mg.genre_id
WHERE g.genre_name = 'Jangari'
ORDER BY m.rating DESC;

-- Seanslar jadvali: film, zal, vaqt, narx
SELECT se.session_id, m.title, h.hall_name, se.start_time, se.ticket_price
FROM sessions se
INNER JOIN movies m ON m.movie_id = se.movie_id
INNER JOIN halls h  ON h.hall_id  = se.hall_id
ORDER BY se.start_time;

-- Chipta cheki: mijoz, film, zal, o'rin, narx, kassir
SELECT t.ticket_id, cu.full_name AS mijoz, m.title AS film,
       h.hall_name AS zal, st.row_label || st.seat_number AS orin,
       t.price, e.full_name AS kassir
FROM tickets t
JOIN customers cu ON cu.customer_id = t.customer_id
JOIN sessions se  ON se.session_id  = t.session_id
JOIN movies m     ON m.movie_id     = se.movie_id
JOIN halls h      ON h.hall_id      = se.hall_id
JOIN seats st     ON st.seat_id     = t.seat_id
JOIN employees e  ON e.employee_id  = t.employee_id
WHERE t.status = 'sotilgan'
ORDER BY t.ticket_id;

-- LEFT JOIN: hali bitta ham chipta sotilmagan seanslar ham ko'rinadi
SELECT se.session_id, m.title, se.start_time, COUNT(t.ticket_id) AS sotilgan
FROM sessions se
JOIN movies m ON m.movie_id = se.movie_id
LEFT JOIN tickets t ON t.session_id = se.session_id AND t.status = 'sotilgan'
GROUP BY se.session_id, m.title, se.start_time
ORDER BY sotilgan, se.start_time;

-- LEFT JOIN: umuman seansi yo'q filmlar
SELECT m.title
FROM movies m
LEFT JOIN sessions se ON se.movie_id = m.movie_id
WHERE se.session_id IS NULL;

-- Janrlar bo'yicha sotilgan chiptalar va tushum
-- (ko'p janrli film har bir janriga alohida hisoblanadi)
SELECT g.genre_name, COUNT(t.ticket_id) AS chiptalar, SUM(t.price) AS tushum
FROM tickets t
JOIN sessions se      ON se.session_id = t.session_id
JOIN movie_genres mg  ON mg.movie_id   = se.movie_id
JOIN genres g         ON g.genre_id    = mg.genre_id
WHERE t.status = 'sotilgan'
GROUP BY g.genre_name
ORDER BY tushum DESC;

-- Zallar bo'yicha band o'rindiqlar foizi (har bir seans uchun)
SELECT se.session_id, m.title, h.hall_name,
       COUNT(t.ticket_id) AS sotilgan,
       h.rows_count * h.seats_per_row AS sigim,
       ROUND(100.0 * COUNT(t.ticket_id) / (h.rows_count * h.seats_per_row), 1) AS bandlik_foizi
FROM sessions se
JOIN movies m ON m.movie_id = se.movie_id
JOIN halls h  ON h.hall_id  = se.hall_id
LEFT JOIN tickets t ON t.session_id = se.session_id AND t.status = 'sotilgan'
GROUP BY se.session_id, m.title, h.hall_name, h.rows_count, h.seats_per_row
ORDER BY se.session_id;


/* =====================================================================
   12-BOSQICH. Subquery (ichki so'rovlar)
   ===================================================================== */

-- Reytingi o'rtacha reytingdan yuqori filmlar
SELECT title, rating
FROM movies
WHERE rating > (SELECT AVG(rating) FROM movies)
ORDER BY rating DESC;

-- Eng yuqori reytingli film
SELECT title, rating
FROM movies
WHERE rating = (SELECT MAX(rating) FROM movies);

-- Kamida bitta seansi bor filmlar
SELECT title
FROM movies
WHERE movie_id IN (SELECT DISTINCT movie_id FROM sessions);

-- Hech bir seansi yo'q filmlar
SELECT title
FROM movies
WHERE movie_id NOT IN (SELECT DISTINCT movie_id FROM sessions);

-- Tanlangan seansdagi (7-seans) BO'SH o'rindiqlar
SELECT st.row_label || st.seat_number AS bosh_orin, st.seat_type
FROM seats st
WHERE st.hall_id = (SELECT hall_id FROM sessions WHERE session_id = 7)
  AND st.seat_id NOT IN (SELECT seat_id
                         FROM tickets
                         WHERE session_id = 7 AND status = 'sotilgan')
ORDER BY st.row_label, st.seat_number;

-- Narxi o'rtacha chipta narxidan qimmat seanslar
SELECT session_id, ticket_price
FROM sessions
WHERE ticket_price > (SELECT AVG(ticket_price) FROM sessions)
ORDER BY ticket_price DESC;

-- Hech qachon chipta olmagan mijozlar
SELECT full_name
FROM customers
WHERE customer_id NOT IN (SELECT DISTINCT customer_id FROM tickets);


/* =====================================================================
   13-BOSQICH. VIEW va INDEX
   ===================================================================== */

-- Film katalogi: film va uning janrlari (tomoshabin ko'radigan ro'yxat)
CREATE VIEW v_movie_catalog AS
SELECT m.movie_id, m.title, m.release_year, m.duration_min,
       m.age_limit, m.rating,
       STRING_AGG(g.genre_name, ', ' ORDER BY g.genre_name) AS janrlar
FROM movies m
JOIN movie_genres mg ON mg.movie_id = m.movie_id
JOIN genres g        ON g.genre_id  = mg.genre_id
GROUP BY m.movie_id, m.title, m.release_year, m.duration_min, m.age_limit, m.rating;

SELECT * FROM v_movie_catalog ORDER BY rating DESC;

-- Seanslar jadvali: sotilgan va bo'sh o'rinlar bilan
CREATE VIEW v_session_schedule AS
SELECT se.session_id, m.title, h.hall_name, se.start_time, se.ticket_price,
       COUNT(t.ticket_id) AS sotilgan,
       h.rows_count * h.seats_per_row - COUNT(t.ticket_id) AS bosh_orinlar
FROM sessions se
JOIN movies m ON m.movie_id = se.movie_id
JOIN halls h  ON h.hall_id  = se.hall_id
LEFT JOIN tickets t ON t.session_id = se.session_id AND t.status = 'sotilgan'
GROUP BY se.session_id, m.title, h.hall_name, se.start_time, se.ticket_price,
         h.rows_count, h.seats_per_row;

SELECT * FROM v_session_schedule WHERE start_time > NOW() ORDER BY start_time;

-- Indekslar: tez-tez qidiriladigan ustunlar uchun
CREATE INDEX idx_sessions_start   ON sessions(start_time);
CREATE INDEX idx_sessions_movie   ON sessions(movie_id);
CREATE INDEX idx_tickets_session  ON tickets(session_id);
CREATE INDEX idx_tickets_customer ON tickets(customer_id);
CREATE INDEX idx_moviegenres_genre ON movie_genres(genre_id);


/* =====================================================================
   14-BOSQICH. Tranzaksiyalar (BEGIN, COMMIT, ROLLBACK)
   ===================================================================== */

-- 1) COMMIT: mijoz 9-seansga (VIP zal, B qator, 4-5 o'rinlar) ikkita chipta oladi
BEGIN;

INSERT INTO tickets (session_id, seat_id, customer_id, employee_id, price, payment_type)
SELECT 9, st.seat_id, 6, 2, se.ticket_price, 'karta'
FROM sessions se
JOIN seats st ON st.hall_id = se.hall_id
WHERE se.session_id = 9 AND st.row_label = 'B' AND st.seat_number IN (4, 5);

COMMIT;

SELECT COUNT(*) AS sotilgan_9_seans FROM tickets WHERE session_id = 9 AND status = 'sotilgan';

-- 2) ROLLBACK: xato qilib barcha seans narxini 1 so'm qilib yuborsak, bekor qilamiz
BEGIN;

UPDATE sessions SET ticket_price = 1;     -- xato!
SELECT session_id, ticket_price FROM sessions;

ROLLBACK;                                  -- o'zgarish bekor qilinadi

SELECT session_id, ticket_price FROM sessions;   -- narxlar joyida

-- 3) Ikki marta sotishdan himoya (faqat namoyish uchun, izohni olib tashlab sinab ko'ring):
--    Bu o'rindiq (7-seans, A1) allaqachon sotilgan, shuning uchun xato beradi
--    ("duplicate key value violates unique constraint uq_active_seat").
-- BEGIN;
-- INSERT INTO tickets (session_id, seat_id, customer_id, employee_id, price, payment_type)
-- SELECT 7, st.seat_id, 12, 2, 55000, 'naqd'
-- FROM seats st WHERE st.hall_id = 1 AND st.row_label = 'A' AND st.seat_number = 1;
-- ROLLBACK;


/* =====================================================================
   15-BOSQICH. Loyihani yakunlash: amaliy savollarga SQL javoblari
   ===================================================================== */

-- 1) Kinoteatrda nechta film va nechta janr bor?
SELECT (SELECT COUNT(*) FROM movies) AS filmlar_soni,
       (SELECT COUNT(*) FROM genres) AS janrlar_soni;

-- 2) Eng ko'p chipta sotilgan film qaysi?
SELECT m.title, COUNT(t.ticket_id) AS sotilgan
FROM tickets t
JOIN sessions se ON se.session_id = t.session_id
JOIN movies m    ON m.movie_id = se.movie_id
WHERE t.status = 'sotilgan'
GROUP BY m.title
ORDER BY sotilgan DESC
LIMIT 1;

-- 3) Umumiy tushum qancha?
SELECT SUM(price) AS umumiy_tushum FROM tickets WHERE status = 'sotilgan';

-- 4) Qaysi janr eng ko'p daromad keltirgan?
SELECT g.genre_name, SUM(t.price) AS tushum
FROM tickets t
JOIN sessions se     ON se.session_id = t.session_id
JOIN movie_genres mg ON mg.movie_id = se.movie_id
JOIN genres g        ON g.genre_id = mg.genre_id
WHERE t.status = 'sotilgan'
GROUP BY g.genre_name
ORDER BY tushum DESC
LIMIT 1;

-- 5) Qaysi mijoz eng ko'p pul sarflagan?
SELECT cu.full_name, SUM(t.price) AS jami
FROM tickets t
JOIN customers cu ON cu.customer_id = t.customer_id
WHERE t.status = 'sotilgan'
GROUP BY cu.full_name
ORDER BY jami DESC
LIMIT 1;

-- 6) Qaysi kassir eng ko'p chipta sotgan?
SELECT e.full_name, COUNT(*) AS sotilgan
FROM tickets t
JOIN employees e ON e.employee_id = t.employee_id
WHERE t.status = 'sotilgan'
GROUP BY e.full_name
ORDER BY sotilgan DESC
LIMIT 1;

-- 7) Eng band zal qaysi (sotilgan chiptalar soni bo'yicha)?
SELECT h.hall_name, COUNT(t.ticket_id) AS sotilgan
FROM tickets t
JOIN sessions se ON se.session_id = t.session_id
JOIN halls h     ON h.hall_id = se.hall_id
WHERE t.status = 'sotilgan'
GROUP BY h.hall_name
ORDER BY sotilgan DESC
LIMIT 1;

-- 8) Oxirgi 7 kunda qancha chipta sotilgan?
SELECT COUNT(*) AS chiptalar, SUM(price) AS summa
FROM tickets
WHERE status = 'sotilgan'
  AND purchase_date >= NOW() - INTERVAL '7 days';

-- 9) Kelgusi seanslar va ulardagi bo'sh o'rinlar
SELECT * FROM v_session_schedule WHERE start_time > NOW() ORDER BY start_time;

-- 10) Bekor qilingan chiptalar soni
SELECT COUNT(*) AS bekor_qilingan FROM tickets WHERE status = 'bekor qilingan';

/* ----------------------------- LOYIHA TUGADI ------------------------ */
