import { pool } from './db';

export async function login(
  email: string,
  password: string
) {
  const { rows } = await pool.query(
    'SELECT id,name,email,role,password FROM users WHERE email=$1',
    [email]
  );

  const user = rows[0];

  if (!user) {
    throw new Error('Invalid credentials');
  }

  if (user.password !== password) {
    throw new Error('Invalid credentials');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

export async function register(
  name: string,
  email: string,
  password: string
) {
  const { rows } = await pool.query(
    `INSERT INTO users(name,email,password,role)
     VALUES($1,$2,$3,'CUSTOMER')
     RETURNING id,name,email,role`,
    [name, email, password]
  );

  return rows[0];
}

export async function getUsers() {
  const { rows } = await pool.query(
    `
    SELECT
      id,
      name,
      email,
      role
    FROM users
    ORDER BY id
    `
  );

  return rows;
}

export async function updateUserRole(
  id: number,
  role: string
) {
  const { rows } = await pool.query(
    `
    UPDATE users
    SET role=$1
    WHERE id=$2
    RETURNING id,name,email,role
    `,
    [role, id]
  );

  return rows[0];
}

export async function deleteUser(id: number) {
  await pool.query(
    'DELETE FROM users WHERE id=$1',
    [id]
  );

  return {
    success: true
  };
}
