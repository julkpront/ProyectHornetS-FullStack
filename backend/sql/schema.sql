-- Esquema de la base de datos de hornet-app.
-- Se ejecuta una vez en pgAdmin (Query Tool) sobre la base de datos de la app.
-- Los datos de las empresas NO están aquí: viven en la base de datos de Data Science
-- y nuestra API los lee por el dominio. Aquí solo guardamos lo que es nuestro.

-- Personas que pueden entrar en la aplicación (vendedores y administradores)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE CHECK (email = LOWER(email)),
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'sales' CHECK (role IN ('sales', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Empresas que los vendedores guardan desde Escanear.
-- Cada empresa tiene un solo dueño (UNIQUE en domain) y un vendedor puede tener
-- como máximo 20 leads activos (pendiente o contactado; lo comprueba la API con MAX_ACTIVE_LEADS).
-- Vendido y descartado cierran el lead: liberan el hueco y otro vendedor puede asignárselo.
CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  domain VARCHAR(253) NOT NULL UNIQUE CHECK (domain = LOWER(domain)),
  user_id INTEGER NOT NULL REFERENCES users(id),
  score SMALLINT CHECK (score BETWEEN 0 AND 100),
  status VARCHAR(12) NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'contactado', 'vendido', 'descartado'))
);
