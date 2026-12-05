import db from './db.js';

const addVolunteer = async (userId, projectId) => {
    const result = await db.query(`
        INSERT INTO project_volunteer (user_id, project_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, project_id) DO NOTHING
    `, [userId, projectId]);

    return result.rowCount > 0;
};

const removeVolunteer = async (userId, projectId) => {
    const result = await db.query(`
        DELETE FROM project_volunteer
        WHERE user_id = $1 AND project_id = $2
    `, [userId, projectId]);

    return result.rowCount > 0;
};

const getVolunteeredProjects = async (userId) => {
    const result = await db.query(`
        SELECT p.project_id, p.title, p.date, p.location
        FROM project AS p
        INNER JOIN project_volunteer AS pv ON p.project_id = pv.project_id
        WHERE pv.user_id = $1
        ORDER BY p.date, p.project_id
    `, [userId]);

    return result.rows;
};

const isVolunteering = async (userId, projectId) => {
    const result = await db.query(`
        SELECT 1 FROM project_volunteer
        WHERE user_id = $1 AND project_id = $2
    `, [userId, projectId]);

    return result.rows.length > 0;
};

export { addVolunteer, removeVolunteer, getVolunteeredProjects, isVolunteering };
