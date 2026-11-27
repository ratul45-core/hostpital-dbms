CREATE DATABASE IF NOT EXISTS hospital_db;
USE hospital_db;

CREATE TABLE departments (
  department_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  location VARCHAR(100)
);

CREATE TABLE doctors (
  doctor_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  specialization VARCHAR(100),
  phone VARCHAR(20),
  department_id INT NOT NULL,
  FOREIGN KEY (department_id) REFERENCES departments(department_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE patients (
  patient_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  age INT,
  gender ENUM('Male','Female','Other') DEFAULT 'Male',
  phone VARCHAR(20),
  address VARCHAR(255)
);

CREATE TABLE appointments (
  appointment_id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  status ENUM('Scheduled','Completed','Cancelled') DEFAULT 'Scheduled',
  notes VARCHAR(255),
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

INSERT INTO departments (name, location) VALUES
('Cardiology','Block A'),('Neurology','Block B'),('Pediatrics','Block C');

INSERT INTO doctors (name, specialization, phone, department_id) VALUES
('Dr. Ayesha Khan','Heart Surgeon','0300111222',1),
('Dr. Ali Raza','Neurologist','0300333444',2),
('Dr. Sara Malik','Child Specialist','0300555666',3);

INSERT INTO patients (name, age, gender, phone, address) VALUES
('Ahmed Hassan',45,'Male','0311111111','Lahore'),
('Fatima Noor',30,'Female','0322222222','Karachi');

INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, notes) VALUES
(1,1,'2026-12-01','Scheduled','Chest pain checkup'),
(2,3,'2026-12-02','Scheduled','Routine visit');
