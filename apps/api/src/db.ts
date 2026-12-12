import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();
const { Pool } = pg;
export const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://edusphere:edusphere_dev@localhost:5432/edusphere' });
export async function query(text: string, params: unknown[] = []) { return pool.query(text, params); }
export async function migrate() {
  await query(`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'learner',
    created_at TIMESTAMPTZ DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
    category TEXT DEFAULT 'General', level TEXT DEFAULT 'Beginner',
    instructor_id INTEGER REFERENCES users(id), published BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS lessons (
    id SERIAL PRIMARY KEY, course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL, content TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 1,
    video_url TEXT, UNIQUE(course_id, position)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT now(), UNIQUE(user_id, course_id)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS progress (
    id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
    completed BOOLEAN DEFAULT false, completed_at TIMESTAMPTZ,
    UNIQUE(user_id, lesson_id)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY, course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL, instructions TEXT NOT NULL, due_date DATE
  )`);
  await query(`CREATE TABLE IF NOT EXISTS submissions (
    id SERIAL PRIMARY KEY, assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
    learner_id INTEGER REFERENCES users(id) ON DELETE CASCADE, answer TEXT NOT NULL,
    status TEXT DEFAULT 'submitted', score NUMERIC, feedback TEXT,
    submitted_at TIMESTAMPTZ DEFAULT now(), UNIQUE(assignment_id, learner_id)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS quiz_attempts (
    id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id), course_id INTEGER REFERENCES courses(id),
    score INTEGER NOT NULL, total INTEGER NOT NULL, answers JSONB DEFAULT '{}', created_at TIMESTAMPTZ DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS certificates (
    id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id), course_id INTEGER REFERENCES courses(id),
    code TEXT UNIQUE NOT NULL, issued_at TIMESTAMPTZ DEFAULT now(), UNIQUE(user_id, course_id)
  )`);
  await query(`CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id), title TEXT NOT NULL,
    body TEXT NOT NULL, read BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT now()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY, actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL,
    entity TEXT NOT NULL, entity_id TEXT, created_at TIMESTAMPTZ DEFAULT now()
  )`);
}
