import dotenv from 'dotenv'; dotenv.config();
import { migrate, query, pool } from './db.js';
import { hashPassword } from './auth.js';
async function seed(){
 await migrate();
 const accounts=[
  ['Ankit Kumar','admin@edusphere.demo','admin'],
  ['Priya Sharma','instructor@edusphere.demo','instructor'],
  ['Rahul Verma','assessor@edusphere.demo','assessor'],
  ['Ankit Learner','learner@edusphere.demo','learner']
 ];
 for(const [name,email,role] of accounts){
  const exists=await query('SELECT id FROM users WHERE email=$1',[email]);
  if(!exists.rowCount)await query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',[name,email,await hashPassword('Demo@12345'),role]);
 }
 const instructor=await query("SELECT id FROM users WHERE email='instructor@edusphere.demo'");
 const existing=await query('SELECT id FROM courses LIMIT 1');
 if(!existing.rowCount){
  const c1=await query("INSERT INTO courses(title,description,category,level,instructor_id) VALUES('Full Stack Web Development','Build modern web applications with HTML, CSS, JavaScript, React and Node.js.','Development','Intermediate',$1) RETURNING id",[instructor.rows[0].id]);
  const c2=await query("INSERT INTO courses(title,description,category,level,instructor_id) VALUES('Python for Data Analytics','Learn Python foundations, data cleaning, analysis and practical visualisation.','Data Science','Beginner',$1) RETURNING id",[instructor.rows[0].id]);
  for(const [course,title,content,pos] of [[c1.rows[0].id,'HTML and CSS Foundations','Learn semantic HTML, responsive layouts and modern CSS fundamentals.',1],[c1.rows[0].id,'JavaScript Essentials','Understand variables, functions, arrays, objects and asynchronous JavaScript.',2],[c1.rows[0].id,'React Components','Build reusable interfaces with components, props and state.',3],[c2.rows[0].id,'Python Basics','Explore Python syntax, collections, functions and modules.',1],[c2.rows[0].id,'Data Analysis with Pandas','Load, clean and summarize structured datasets.',2]] as any[]){
   await query('INSERT INTO lessons(course_id,title,content,position) VALUES($1,$2,$3,$4)',[course,title,content,pos]);
  }
  await query("INSERT INTO assignments(course_id,title,instructions,due_date) VALUES($1,'Build a responsive portfolio','Create a responsive personal portfolio page and explain your component structure.',CURRENT_DATE+14)",[c1.rows[0].id]);
  await query("INSERT INTO assignments(course_id,title,instructions,due_date) VALUES($1,'Python data summary','Write a Python script that reads a CSV and reports row counts and summary statistics.',CURRENT_DATE+21)",[c2.rows[0].id]);
 }
 const learner=await query("SELECT id FROM users WHERE email='learner@edusphere.demo'");
 const course=await query('SELECT id FROM courses ORDER BY id LIMIT 1');
 await query('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[learner.rows[0].id,course.rows[0].id]);
 await query("INSERT INTO notifications(user_id,title,body) SELECT $1,'Welcome to EduSphere','Your learning dashboard is ready. Continue your first course.' WHERE NOT EXISTS(SELECT 1 FROM notifications WHERE user_id=$1)",[learner.rows[0].id]);
 console.log('Seed complete. Demo password for all accounts: Demo@12345');
 await pool.end();
}
seed().catch(e=>{console.error(e);process.exit(1);});
