CREATE TABLE IF NOT EXISTS project_volunteer (
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    project_id INT NOT NULL REFERENCES project(project_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, project_id)
);
