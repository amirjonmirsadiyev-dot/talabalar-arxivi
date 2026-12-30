-- SQL mashqlar uchun namuna baza (MySQL)
CREATE DATABASE oquv;
USE oquv;

CREATE TABLE guruh (
  id   INT PRIMARY KEY,
  nom  VARCHAR(20) NOT NULL
);

CREATE TABLE talaba (
  id        INT PRIMARY KEY,
  ism       VARCHAR(50) NOT NULL,
  shahar    VARCHAR(30),
  guruh_id  INT,
  FOREIGN KEY (guruh_id) REFERENCES guruh(id)
);

CREATE TABLE fan (
  id      INT PRIMARY KEY,
  nom     VARCHAR(50) NOT NULL,
  kredit  INT
);

CREATE TABLE baho (
  talaba_id  INT,
  fan_id     INT,
  ball       INT,
  PRIMARY KEY (talaba_id, fan_id),
  FOREIGN KEY (talaba_id) REFERENCES talaba(id),
  FOREIGN KEY (fan_id) REFERENCES fan(id)
);

INSERT INTO guruh VALUES (1, 'A-1'), (2, 'A-2'), (3, 'A-3');

INSERT INTO talaba VALUES
  (1, 'Aziz',    'Buxoro',    1),
  (2, 'Dilnoza', 'Samarqand', 1),
  (3, 'Jasur',   'Buxoro',    2),
  (4, 'Malika',  'Navoiy',    2),
  (5, 'Sardor',  'Samarqand', 1),
  (6, 'Zilola',  NULL,        NULL);

INSERT INTO fan VALUES
  (1, 'Algebra',   6),
  (2, 'Tarmoqlar', 6),
  (3, 'Baza',      5);

INSERT INTO baho VALUES
  (1, 1, 86), (1, 2, 74), (1, 3, 91),
  (2, 1, 95), (2, 2, 88),
  (3, 1, 58), (3, 3, 67),
  (4, 2, 79), (4, 3, 82),
  (5, 1, 71), (5, 2, 55), (5, 3, 64);
