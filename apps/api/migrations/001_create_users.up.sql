-- 001: usuarios de la aplicación (vendedores y administradores)
CREATE TYPE user_role AS ENUM ('sales', 'admin');

CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text        NOT NULL UNIQUE
                            CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254),
  password_hash text        NOT NULL,
  role          user_role   NOT NULL DEFAULT 'sales',
  is_active     boolean     NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
