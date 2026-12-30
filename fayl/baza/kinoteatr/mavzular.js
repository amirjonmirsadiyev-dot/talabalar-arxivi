/* HEMIS'dagi mavzular va ularning loyihadagi o'rni.
   id: M ma'ruza, A amaliy. Tartib raqamlari HEMIS'da yo'q, o'qish oson bo'lishi uchun shu yerda qo'yilgan.
   sql: qur.mjs har birini PostgreSQL'da bajarib tekshiradi. xato: shu so'rov ataylab xato beradi.
   nazariya: loyihada ishlatilmagan, faqat tushuntirilgan. */
window.MAVZULAR = [
  { id: "M1", nom: "Kirish. Ma'lumotlar bazasining maqsadi, vazifalari va asosiy tushunchalari", qayer: "Loyihaning o'zi",
    matn: "Daftar yoki Excel'da bitta joyni ikki kishiga sotib yuborish oson. Baza hamma ma'lumotni bir joyda saqlaydi va xato yozuvni o'zi qaytaradi.",
    sql: `SELECT (SELECT COUNT(*) FROM film)    AS filmlar,
       (SELECT COUNT(*) FROM seans)   AS seanslar,
       (SELECT COUNT(*) FROM orindiq) AS orindiqlar,
       (SELECT COUNT(*) FROM chipta)  AS chiptalar;` },
  { id: "M2", nom: "Ma'lumot bazasining arxitekturasi va uch bosqichli arxitekturasi", qayer: "v_seans va v_chek ko'rinishlari, indekslar",
    matn: "Tashqi bosqich: kassir ko'radigan v_seans. Konseptual bosqich: jadvallar. Ichki bosqich: indekslar va diskdagi fayllar. Jadval o'zgarsa ham kassir o'sha ko'rinishni ko'raveradi.",
    sql: `SELECT table_name AS nomi,
       CASE table_type WHEN 'VIEW' THEN 'tashqi: ko''rinish' ELSE 'konseptual: jadval' END AS bosqich
FROM information_schema.tables
WHERE table_schema = 'public'
UNION ALL
SELECT indexname, 'ichki: indeks' FROM pg_indexes
WHERE indexname IN ('bitta_orin', 'seans_vaqti', 'chipta_mijoz')
ORDER BY bosqich DESC, nomi;` },
  { id: "M3", nom: "Ma'lumot bazasi modellari va mohiyat-aloqa modeli", qayer: "Baza sxemasi",
    matn: "Mohiyat: film, zal, mijoz kabi narsa. Aloqa: ular orasidagi bog'lanish. Film bilan janr ko'pga-ko'p bog'langan, shuning uchun o'rtada film_janr turadi.",
    sql: `SELECT f.nom AS film, STRING_AGG(j.nom, ', ' ORDER BY j.nom) AS janrlar
FROM film f
JOIN film_janr fj ON fj.film_id = f.id
JOIN janr j       ON j.id = fj.janr_id
GROUP BY f.id, f.nom
ORDER BY f.nom
LIMIT 6;` },
  { id: "M4", nom: "Relyatsion algebra va relyatsion hisoblash elementlari", qayer: "Har bir SELECT ichida",
    matn: "Tanlash (σ) qatorlarni ajratadi: WHERE. Proyeksiya (π) ustunlarni ajratadi: SELECT ro'yxati. Birlashtirish (⋈) jadvallarni ulaydi: JOIN.\nπ nom, boshlanish ( σ yosh = 18 ( film ⋈ seans ) )",
    sql: `SELECT f.nom, s.boshlanish            -- π proyeksiya
FROM film f
JOIN seans s ON s.film_id = f.id      -- ⋈ birlashtirish
WHERE f.yosh = 18                     -- σ tanlash
ORDER BY s.boshlanish;` },
  { id: "M5", nom: "Ma'lumotlar bazasini normallashtirish: 1NF, 2NF, 3NF va Kodd normal formalari", qayer: "film_janr, orindiq va mijoz jadvallari",
    matn: "1NF: bitta katakda bitta qiymat, shuning uchun janrlar alohida jadvalda. 2NF: film nomi film_janr'da emas, film'da. 3NF: zal nomi chiptada emas, zal'da. Natijada nom bitta joyda o'zgaradi.",
    sql: `-- Zal nomi atigi 1 qatorda o'zgaradi, hamma chekda yangisi ko'rinadi
SELECT z.nom AS zal, COUNT(c.id) AS shu_zaldagi_chiptalar
FROM zal z
JOIN seans s  ON s.zal_id = z.id
JOIN chipta c ON c.seans_id = s.id
GROUP BY z.nom
ORDER BY 2 DESC;` },
  { id: "M6", nom: "Ma'lumotlar bazasini rejalashtirish, loyihalash va administratorlash", qayer: "sql papkasidagi 4 ta fayl tartibi",
    matn: "Ish bosqichma-bosqich qilingan: 1) jadvallar, 2) himoya: funksiya, trigger va ko'rinish, 3) namuna ma'lumotlar, 4) rollar. Tartib buzilsa xato chiqadi: jadvalsiz ma'lumot kiritib bo'lmaydi.",
    sql: `SELECT tgname AS trigger, tgrelid::regclass AS jadval
FROM pg_trigger
WHERE NOT tgisinternal
ORDER BY 1;` },
  { id: "M7", nom: "Ma'lumotlar bazasini administratorlash", qayer: "04_rollar.sql",
    matn: "Kassir chipta sotadi, lekin narxni o'zgartira olmaydi va maoshlarni ko'rmaydi. Quyidagi so'rov kassir nomidan yuboriladi va baza uni rad etadi. Zaxira nusxa pg_dump buyrug'i bilan olinadi.",
    xato: "permission denied for table seans",
    sql: `BEGIN;
SET LOCAL ROLE kassir;
UPDATE seans SET narx = 1000 WHERE id = 10;` },
  { id: "M8", nom: "SQL tili va SQL operatorlarini yozish", qayer: "Hamma sql fayllar",
    matn: "DDL jadval tuzadi: CREATE, ALTER, DROP. DML ma'lumot bilan ishlaydi: SELECT, INSERT, UPDATE, DELETE. DCL ruxsat beradi: GRANT, REVOKE. TCL tranzaksiyani boshqaradi: BEGIN, COMMIT, ROLLBACK.",
    sql: `SELECT id, nom, yil, reyting
FROM film
ORDER BY reyting DESC, nom
LIMIT 5;` },
  { id: "M9", nom: "SQL tili yordamida ma'lumotlarni tavsiflash", qayer: "01_jadvallar.sql",
    matn: "Ustunning turi va sharti jadval yaratilganda yoziladi. NOT NULL bo'sh qoldirmaydi, CHECK noto'g'ri qiymatni o'tkazmaydi, DEFAULT o'zi to'ldiradi.",
    sql: `SELECT column_name AS ustun, data_type AS turi, is_nullable AS bosh_bolsa_boladimi
FROM information_schema.columns
WHERE table_name = 'chipta'
ORDER BY ordinal_position;` },
  { id: "M10", nom: "Ma'lumotlar manipulyatsiya qilishda oddiy so'rovlar yaratish", qayer: "Mijoz qo'shish va o'zgartirish",
    matn: "INSERT qo'shadi, UPDATE o'zgartiradi, DELETE o'chiradi. UPDATE va DELETE'da WHERE unutilsa, hamma qator o'zgarib ketadi.",
    sql: `INSERT INTO mijoz (ism, tugilgan) VALUES ('Sinov Mijoz', '2000-01-01');
UPDATE mijoz SET telefon = '+998900000099' WHERE ism = 'Sinov Mijoz';
SELECT ism, telefon FROM mijoz WHERE ism = 'Sinov Mijoz';
DELETE FROM mijoz WHERE ism = 'Sinov Mijoz';` },
  { id: "M11", nom: "SQLda jarayonlar va standart funksiyalar", qayer: "chipta_sot funksiyasi va 2 ta trigger",
    matn: "chipta_sot bitta chaqiruvda hammasini tekshiradi: seans boshlanmaganmi, o'rindiq bormi, mijozning yoshi yetadimi. 14 yoshli mijoz 18+ filmga chipta ololmaydi.",
    xato: "Film 18+, mijoz esa 14 yoshda",
    sql: `SELECT chipta_sot(17, 'A', 5, 13, 2, 'karta');` },
  { id: "M12", nom: "Tranzaksiyalarni boshqarishda so'rovlar yaratish", qayer: "Xato narxni qaytarish",
    matn: "BEGIN bilan COMMIT orasidagi amallar yo hammasi bajariladi, yo hech biri. Bu yerda hamma narx adashib 1 so'm bo'ladi, ROLLBACK esa joyiga qaytaradi.",
    sql: `BEGIN;
UPDATE seans SET narx = 1;
ROLLBACK;
SELECT MIN(narx) AS eng_arzon, MAX(narx) AS eng_qimmat FROM seans;` },
  { id: "M13", nom: "Ochiq ma'lumotlar bazasi aloqasi (ODBC) interfeysi", qayer: "Loyihada ishlatilmagan", nazariya: true,
    matn: "ODBC har xil dasturni har xil bazaga bitta usulda ulaydi. Bu sahifa PostgreSQL bilan to'g'ridan-to'g'ri gaplashadi. Kompyuterdagi bazaga Python'dan ODBC orqali ulanish taxminan shunday yoziladi (bu yerda sinab ko'rilmagan):",
    kod: `import os, pyodbc
b = pyodbc.connect("DRIVER={PostgreSQL Unicode};SERVER=localhost;"
                   "DATABASE=kinoteatr;UID=postgres;PWD=" + os.environ["PAROL"])
for q in b.execute("SELECT film, bosh FROM v_seans WHERE id = ?", 10):
    print(q)` },
  { id: "M14", nom: "Ma'lumotlar bazasini web-ilovalar bilan integratsiyasi", qayer: "Kassa oynasi",
    matn: "Tugma bosilganda sahifa bazaga so'rov yuboradi va javobni ekranga chizadi. Qiymatlar $1, $2 orqali alohida ketadi, shuning uchun yozuv maydoniga SQL yozib bazani buzib bo'lmaydi (SQL injection).",
    kod: `const javob = await db.query(
  "SELECT chipta_sot($1, $2, $3, $4, $5, $6) AS raqam",
  [seans, qator, raqam, mijoz, kassir, tolov]);` },
  { id: "M15", nom: "Ma'lumotlarni taqsimlangan qayta ishlash", qayer: "Ikki filial hisoboti", filial: true,
    matn: "Har bir filial o'z hisobini o'zi chiqaradi, markazga faqat tayyor jami keladi. Tugmani bosganda brauzerda ikkinchi alohida baza ishga tushadi.",
    kod: `// So'rov ikkala bazaga bir vaqtda ketadi, natijalar keyin qo'shiladi
const jami = await Promise.all([bazaA, bazaB].map((b) =>
  b.query("SELECT COUNT(*) AS chipta, SUM(narx) AS tushum FROM chipta WHERE holat = 'sotilgan'")));` },
  { id: "M16", nom: "Taqsimlangan ma'lumotlar bazasi va Internet", qayer: "Ikki filial hisoboti (kichik namuna)", filial: true,
    matn: "Haqiqiy tarmoqda filiallar har xil shaharda turadi va Internet orqali ulanadi. Aloqa uzilsa ham filial o'zi chipta sotaveradi. Bu yerda ikkala baza bitta brauzerda, Internet qismi ko'rsatilmagan." },
  { id: "A1", nom: "Ma'lumotlar bazasida relyatsion model va munosabatlar", qayer: "FOREIGN KEY bog'lanishlar",
    matn: "Chipta mijozga, seansga, o'rindiqqa va kassirga raqam orqali bog'langan. Yo'q seansga chipta yozib bo'lmaydi: baza o'zi rad etadi.",
    xato: "violates foreign key constraint",
    sql: `INSERT INTO chipta (seans_id, orindiq_id, mijoz_id, xodim_id, narx, tolov)
VALUES (999, 1, 1, 2, 45000, 'karta');` },
  { id: "A2", nom: "Ma'lumotlar bazasini loyihalash, mohiyat-aloqa diagrammasini qurish", qayer: "Baza sxemasi",
    matn: "Diagramma avval chizilgan, jadvallar keyin yozilgan. Pastdagi so'rov hamma bog'lanishni bazaning o'zidan o'qiydi.",
    sql: `SELECT conrelid::regclass AS jadval, confrelid::regclass AS nimaga_boglangan
FROM pg_constraint
WHERE contype = 'f'
ORDER BY conrelid::regclass::text, confrelid::regclass::text;` },
  { id: "A3", nom: "Ma'lumotlar bazasini shakllantirishda ishlatiladigan texnologiyalar", qayer: "PostgreSQL, PGlite va JavaScript",
    matn: "Baza PostgreSQL'da. PGlite uni brauzer ichida ishlatadi, shuning uchun o'rnatish shart emas. Sahifa oddiy HTML, CSS va JavaScript.",
    sql: `SELECT SPLIT_PART(VERSION(), ' on ', 1) AS dastur, CURRENT_DATABASE() AS baza;` },
  { id: "A4", nom: "SQL tilida jadvallar yaratish, o'zgartirish va o'chirish", qayer: "01_jadvallar.sql",
    matn: "10 ta jadval CREATE TABLE bilan yaratilgan. Film jadvaliga malumot ustuni keyin ALTER TABLE bilan qo'shilgan.",
    sql: `CREATE TABLE aksiya (id INT PRIMARY KEY, nom VARCHAR(50));
ALTER TABLE aksiya ADD COLUMN chegirma INT CHECK (chegirma BETWEEN 1 AND 50);
INSERT INTO aksiya VALUES (1, 'Talabalar kuni', 20);
SELECT * FROM aksiya;
DROP TABLE aksiya;` },
  { id: "A5", nom: "Ma'lumotlarni saralash. WHERE standart so'zidan foydalanish", qayer: "Kassa: kelgusi seanslar",
    matn: "Kassir faqat hali boshlanmagan seanslarni ko'rishi kerak. WHERE shu shartni qo'yadi, ORDER BY vaqt bo'yicha tartiblaydi.",
    sql: `SELECT film, zal, boshlanish, bosh
FROM v_seans
WHERE boshlanish > LOCALTIMESTAMP
ORDER BY boshlanish;` },
  { id: "A6", nom: "Ma'lumotlarni tanlash va ular ustida amallar. AND, OR, NOT mantiqiy so'zlari", qayer: "Film tanlash",
    matn: "Bolalar bilan ko'rsa bo'ladigan, 2 soatdan qisqa va reytingi yaxshi film. NOT esa Multfilm bo'lmaganini ajratadi.",
    sql: `SELECT nom, davomiylik, yosh, reyting
FROM film
WHERE (yosh = 0 OR yosh = 6)
  AND davomiylik < 120
  AND NOT reyting < 7.8
ORDER BY reyting DESC;` },
  { id: "A7", nom: "GROUP BY va ORDER BY bilan so'rov yaratish. HAVING orqali so'rovlar", qayer: "Hisobot oynasi",
    matn: "GROUP BY chiptalarni film bo'yicha guruhlaydi, SUM tushumni qo'shadi. HAVING tayyor guruhlardan 1 milliondan ko'p yig'ganini qoldiradi.",
    sql: `SELECT f.nom AS film, COUNT(*) AS chipta, SUM(c.narx) AS tushum
FROM chipta c
JOIN seans s ON s.id = c.seans_id
JOIN film f  ON f.id = s.film_id
WHERE c.holat = 'sotilgan'
GROUP BY f.nom
HAVING SUM(c.narx) > 1000000
ORDER BY tushum DESC;` },
  { id: "A8", nom: "Standart funksiyalardan foydalanib so'rovlar yaratish", qayer: "Yosh, sana va narx ko'rsatish",
    matn: "AGE yoshni hisoblaydi, TO_CHAR sanani o'qishli qiladi, COALESCE bo'sh telefon o'rniga matn qo'yadi, ROUND yaxlitlaydi.",
    sql: `SELECT UPPER(ism) AS ism,
       EXTRACT(YEAR FROM AGE(tugilgan)) AS yosh,
       TO_CHAR(tugilgan, 'DD.MM.YYYY') AS tugilgan,
       COALESCE(telefon, 'telefon yo''q') AS telefon
FROM mijoz
ORDER BY mijoz.tugilgan DESC
LIMIT 4;` },
  { id: "A9", nom: "UNION, INTERSECT va MINUS standart buyruqlaridan foydalanish", qayer: "Mijozlarni solishtirish",
    matn: "INTERSECT ikkala ro'yxatda borlarni, UNION hammasini, MINUS birinchisida bor, ikkinchisida yo'qlarni beradi. MINUS Oracle'da shunday yoziladi, PostgreSQL'da uning nomi EXCEPT.",
    sql: `-- Interstellar'ga chipta olgan, lekin Titanic'ka olmagan mijozlar
SELECT mijoz FROM v_chek WHERE film = 'Interstellar' AND holat = 'sotilgan'
EXCEPT
SELECT mijoz FROM v_chek WHERE film = 'Titanic' AND holat = 'sotilgan'
ORDER BY mijoz;` },
  { id: "A10", nom: "NoSQL ma'lumotlar bazasi va uning asosiy tamoyillari", qayer: "film.malumot ustuni (JSONB)",
    matn: "Rejissyor, til va format har filmda har xil: birida bor, birida yo'q. Bunday ma'lumot NoSQL'dagi kabi hujjat (JSON) ko'rinishida saqlangan. Baza baribir relyatsion, alohida NoSQL baza ishlatilmagan.",
    sql: `SELECT nom, malumot->>'rejissyor' AS rejissyor, malumot->'tillar' AS tillar
FROM film
WHERE malumot @> '{"format": "IMAX"}'
ORDER BY nom;` },
  { id: "A11", nom: "ORACLE ma'lumotlar bazasi", qayer: "Loyihada ishlatilmagan", nazariya: true,
    matn: "Loyiha PostgreSQL'da yozilgan. Oracle'ga ko'chirilsa, asosan shu joylari o'zgaradi (Oracle'da sinab ko'rilmagan):",
    jadval: [["PostgreSQL", "Oracle"], ["VARCHAR(40)", "VARCHAR2(40)"], ["NUMERIC(10,2)", "NUMBER(10,2)"], ["EXCEPT", "MINUS"], ["PL/pgSQL funksiya", "PL/SQL funksiya"], ["STRING_AGG", "LISTAGG"], ["LOCALTIMESTAMP", "SYSDATE yoki LOCALTIMESTAMP"]] },
];
