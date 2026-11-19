# 🗄️ HERACLES — Modelagem do Banco de Dados (MySQL 8.0+)

Este script SQL contempla toda a arquitetura Multi-Tenant da **HERACLES**: desde o painel **Super Admin (SaaS & CMS)** até a operação diária de cada **Academia Assinante** e o **Web App dos Alunos**.

---

## Script SQL Completo (`heracles_schema.sql`)

```sql
CREATE DATABASE IF NOT EXISTS heracles_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE heracles_db;

-- ==========================================================
-- CAMADA 1: GOVERNANÇA SAAS & CMS (PAINEL MASTER ADMIN)
-- ==========================================================

-- 1. Academias Clientes (Tenants do SaaS)
CREATE TABLE saas_academies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,            -- Ex: Olympus Iron Club
    slug VARCHAR(80) UNIQUE NOT NULL,      -- Ex: olympus-iron
    cnpj VARCHAR(20) NULL,
    owner_name VARCHAR(100) NOT NULL,
    owner_phone VARCHAR(20) NOT NULL,
    pix_key VARCHAR(140) NULL,             -- Chave PIX da unidade para renovação e cobrança WhatsApp
    city_state VARCHAR(80) NOT NULL,
    saas_plan ENUM('spartan', 'titan', 'olympus') DEFAULT 'titan',
    monthly_fee DECIMAL(10, 2) NOT NULL,   -- Valor pago pela academia à HERACLES
    due_date DATE NOT NULL,                -- Vencimento da assinatura do software
    tolerance_days INT NOT NULL DEFAULT 0, -- Dias de tolerância antes de bloquear a ficha no Web App
    status ENUM('active', 'trial', 'overdue', 'suspended') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Configurações do Site Institucional (CMS em Tempo Real)
CREATE TABLE cms_settings (
    id INT PRIMARY KEY DEFAULT 1,
    hero_badge VARCHAR(120) NOT NULL,
    hero_title VARCHAR(180) NOT NULL,
    hero_subtitle TEXT NOT NULL,
    hero_image_url VARCHAR(255) NOT NULL,
    promo_banner_text VARCHAR(200) NULL,
    promo_banner_active BOOLEAN DEFAULT TRUE,
    price_spartan DECIMAL(10, 2) NOT NULL DEFAULT 149.00,
    price_titan DECIMAL(10, 2) NOT NULL DEFAULT 249.00,
    price_olympus DECIMAL(10, 2) NOT NULL DEFAULT 399.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Galeria de Fotos do Site Institucional (CMS)
CREATE TABLE cms_gallery (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    category VARCHAR(60) NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================================
-- CAMADA 2: GESTÃO DA UNIDADE (PAINEL DA ACADEMIA)
-- ==========================================================

-- 4. Usuários do Sistema (Super Admin, Diretores de Academia e Instrutores)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NULL,                   -- NULL quando for Super Admin da HERACLES
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('super_admin', 'gym_admin', 'instructor') DEFAULT 'gym_admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE
);

-- 5. Planos de Matrícula da Academia para seus Alunos
CREATE TABLE plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NOT NULL,
    name VARCHAR(50) NOT NULL,             -- Ex: Mensal, Trimestral, Anual
    duration_days INT NOT NULL,            -- Ex: 30, 90, 365
    price DECIMAL(10, 2) NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE
);

-- 6. Alunos da Academia (Controle direto de vencimento sem catraca)
CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL,              -- Login do aluno no Web App
    password_hash VARCHAR(255) NULL,       -- Senha simples (ex: 4 últimos dígitos do CPF)
    phone VARCHAR(20) NOT NULL,            -- WhatsApp para cobrança em 1 clique
    birth_date DATE NULL,
    medical_notes TEXT NULL,
    plan_id INT NULL,
    due_date DATE NOT NULL,                -- Data de vencimento atual (Coração do Semáforo)
    workout_request BOOLEAN DEFAULT FALSE, -- TRUE quando o aluno solicita nova ficha pelo App
    streak_count INT NOT NULL DEFAULT 0,   -- Contador de ofensiva (treinos concluídos)
    last_workout_at DATETIME NULL,         -- Data/hora do último treino finalizado (filtro Sumidos +10d)
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_cpf_per_academy (academy_id, cpf),
    INDEX idx_students_semaphore (academy_id, active, due_date, last_workout_at),
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL
);

-- 7. Entradas Financeiras da Academia (Mensalidades e Vendas Avulsas)
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NOT NULL,
    student_id INT NULL,                   -- NULL para venda avulsa de balcão (ex: Água/Whey)
    description VARCHAR(100) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    reference_due_date DATE NULL,
    paid_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('pix', 'card', 'cash') NOT NULL,
    received_by INT NULL,
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL,
    FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 8. Saídas / Despesas Fixas e Variáveis da Academia
CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,           -- Ex: Aluguel, Energia, Manutenção de Polia
    category ENUM('fixed', 'maintenance', 'personnel', 'other') DEFAULT 'fixed',
    amount DECIMAL(10, 2) NOT NULL,
    paid_at DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE
);

-- ==========================================================
-- CAMADA 3: TREINOS, EVOLUÇÃO E ENGAMENTO (WEB APP DO ALUNO)
-- ==========================================================

-- 9. Biblioteca de Exercícios
CREATE TABLE exercises (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NULL,                   -- NULL = Exercício global padrão da HERACLES
    name VARCHAR(100) NOT NULL,
    muscle_group VARCHAR(50) NOT NULL,
    media_url VARCHAR(255) NULL
);

-- 10. Fichas de Treino (Individuais ou Templates)
CREATE TABLE workout_sheets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    academy_id INT NOT NULL,
    student_id INT NULL,                   -- NULL quando for um Template da academia
    is_template BOOLEAN DEFAULT FALSE,
    title VARCHAR(100) NOT NULL,
    goal VARCHAR(100) NULL,
    notes TEXT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (academy_id) REFERENCES saas_academies(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 11. Exercícios da Ficha de Treino
CREATE TABLE workout_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    workout_sheet_id INT NOT NULL,
    exercise_id INT NOT NULL,
    division CHAR(1) NOT NULL,             -- 'A', 'B', 'C', 'D', 'E'
    sets INT NOT NULL,
    reps VARCHAR(30) NOT NULL,
    weight_kg VARCHAR(20) NULL,            -- Editável pelo aluno no Web App
    rest_seconds INT DEFAULT 60,           -- Aciona o cronômetro do aluno
    notes VARCHAR(255) NULL,
    order_index INT DEFAULT 0,
    FOREIGN KEY (workout_sheet_id) REFERENCES workout_sheets(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id)
);

-- 12. Histórico de Treinos Concluídos (Frequência Orgânica sem Catraca)
CREATE TABLE workout_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    division CHAR(1) NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_workout_logs_student (student_id, completed_at DESC),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 13. Avaliações Físicas e Medidas Corporais
CREATE TABLE assessments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    weight_kg DECIMAL(5, 2) NOT NULL,
    height_cm INT NOT NULL,
    chest_cm DECIMAL(5, 2) NULL,
    waist_cm DECIMAL(5, 2) NULL,
    arm_cm DECIMAL(5, 2) NULL,
    thigh_cm DECIMAL(5, 2) NULL,
    assessed_at DATE NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
```