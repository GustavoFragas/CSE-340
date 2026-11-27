import db from './db.js';
import bcrypt from 'bcrypt';

const createUser = async (name, email, passwordHash) => {
    const roleResult = await db.query(
        'SELECT role_id FROM roles WHERE role_name = $1',
        ['user']
    );

    if (roleResult.rows.length === 0) {
        throw new Error('Standard user role is unavailable');
    }

    const query = `
        INSERT INTO users (name, email, password_hash, role_id)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
        RETURNING user_id
    `;
    const queryParams = [name, email, passwordHash, roleResult.rows[0].role_id];
    const result = await db.query(query, queryParams);

    return result.rows.length > 0 ? result.rows[0].user_id : null;
};

const getAllUsers = async () => {
    const query = `
        SELECT u.name, u.email, r.role_name
        FROM users u
        LEFT JOIN roles r ON u.role_id = r.role_id
        ORDER BY u.name, u.email
    `;
    const result = await db.query(query);

    return result.rows;
};

const findUserByEmail = async (email) => {
    const query = `
        SELECT u.user_id, u.name, u.email, u.password_hash, r.role_name
        FROM users u
        LEFT JOIN roles r ON u.role_id = r.role_id
        WHERE u.email = $1
    `;
    const queryParams = [email];
    const result = await db.query(query, queryParams);

    return result.rows.length > 0 ? result.rows[0] : null;
};

const verifyPassword = async (password, passwordHash) => {
    return bcrypt.compare(password, passwordHash);
};

const authenticateUser = async (email, password) => {
    const user = await findUserByEmail(email);
    if (!user || !await verifyPassword(password, user.password_hash)) {
        return null;
    }

    const { password_hash, ...authenticatedUser } = user;
    return authenticatedUser;
};

export { createUser, authenticateUser, getAllUsers };
