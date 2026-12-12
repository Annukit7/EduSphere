import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { pool, query, migrate } from './db.js';
import { auth, allow, hashPassword, verifyPassword, tokenFor } from './auth.js';
import { openapi } from './openapi.js';
dotenv.config();
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use((req,res,next)=>{ res.setHeader('X-Request-Id', randomUUID()); next(); });
app.get('/api/docs', (_req,res)=>res.json(openapi));
app.get('/api/health', async (_req,res)=>{ try { await query('SELECT 1'); res.json({status:'ok', service:'edusphere-api'}); } catch { res.status(503).json({status:'degraded'}); } });

app.post('/api/auth/signup', async (req,res)=>{
  const schema=z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(8)});
  const parsed=schema.safeParse(req.body); if(!parsed.success) return res.status(400).json({error:'Enter a valid name, email and password (8+ characters)'});
  try { const {name,email,password}=parsed.data; const result=await query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',[name,email.toLowerCase(),await hashPassword(password),'learner']); const user=result.rows[0]; res.status(201).json({user,token:tokenFor(user)}); }
  catch { res.status(409).json({error:'An account with this email already exists'}); }
});
app.post('/api/auth/signin', async (req,res)=>{
  const parsed=z.object({email:z.string().email(),password:z.string().min(1)}).safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Email and password are required'});
  const result=await query('SELECT id,name,email,role,password_hash FROM users WHERE email=$1',[parsed.data.email.toLowerCase()]);
  const user=result.rows[0]; if(!user || !(await verifyPassword(parsed.data.password,user.password_hash))) return res.status(401).json({error:'Incorrect email or password'});
  delete user.password_hash; res.json({user,token:tokenFor(user)});
});
app.get('/api/me',auth,(req,res)=>res.json({user:req.user}));

app.get('/api/courses', async (_req,res)=>{ const r=await query(`SELECT c.*,u.name AS instructor,(SELECT count(*) FROM enrollments e WHERE e.course_id=c.id) AS learners FROM courses c LEFT JOIN users u ON u.id=c.instructor_id WHERE c.published=true ORDER BY c.id`); res.json(r.rows); });
app.get('/api/courses/:id', async (req,res)=>{ const r=await query('SELECT c.*,u.name instructor FROM courses c LEFT JOIN users u ON u.id=c.instructor_id WHERE c.id=$1',[req.params.id]); if(!r.rowCount) return res.status(404).json({error:'Course not found'}); const lessons=await query('SELECT * FROM lessons WHERE course_id=$1 ORDER BY position',[req.params.id]); res.json({...r.rows[0],lessons:lessons.rows}); });
app.post('/api/courses',auth,allow('admin','instructor','course_author'),async(req,res)=>{
  const p=z.object({title:z.string().min(3),description:z.string().min(10),category:z.string().default('General'),level:z.string().default('Beginner')}).safeParse(req.body);
  if(!p.success)return res.status(400).json({error:'Course title and description are required'});
  const r=await query('INSERT INTO courses(title,description,category,level,instructor_id,published) VALUES($1,$2,$3,$4,$5,true) RETURNING *',[p.data.title,p.data.description,p.data.category,p.data.level,req.user!.id]);
  await query('INSERT INTO audit_logs(actor_id,action,entity,entity_id) VALUES($1,$2,$3,$4)',[req.user!.id,'course.created','course',String(r.rows[0].id)]); res.status(201).json(r.rows[0]);
});
app.post('/api/courses/:id/lessons',auth,allow('admin','instructor','course_author'),async(req,res)=>{
  const p=z.object({title:z.string().min(2),content:z.string().min(2),position:z.number().int().positive(),videoUrl:z.string().optional()}).safeParse(req.body);
  if(!p.success)return res.status(400).json({error:'Invalid lesson details'});
  const c=await query('SELECT * FROM courses WHERE id=$1',[req.params.id]); if(!c.rowCount)return res.status(404).json({error:'Course not found'});
  if(req.user!.role!=='admin' && c.rows[0].instructor_id!==req.user!.id)return res.status(403).json({error:'Only the course owner can edit this course'});
  const r=await query('INSERT INTO lessons(course_id,title,content,position,video_url) VALUES($1,$2,$3,$4,$5) RETURNING *',[req.params.id,p.data.title,p.data.content,p.data.position,p.data.videoUrl||null]); res.status(201).json(r.rows[0]);
});
app.post('/api/courses/:id/enroll',auth,async(req,res)=>{
  try { const r=await query('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) RETURNING *',[req.user!.id,req.params.id]); res.status(201).json(r.rows[0]); }
  catch { res.status(409).json({error:'Already enrolled or course does not exist'}); }
});
app.get('/api/my/enrollments',auth,async(req,res)=>{ const r=await query(`SELECT c.*,e.enrolled_at,(SELECT count(*) FROM lessons l WHERE l.course_id=c.id) lesson_count,(SELECT count(*) FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=$1 AND p.completed AND l.course_id=c.id) completed_count FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=$1`,[req.user!.id]); res.json(r.rows); });
app.post('/api/lessons/:id/complete',auth,async(req,res)=>{
  const check=await query('SELECT l.course_id FROM lessons l JOIN enrollments e ON e.course_id=l.course_id WHERE l.id=$1 AND e.user_id=$2',[req.params.id,req.user!.id]);
  if(!check.rowCount)return res.status(403).json({error:'Enroll in this course before completing lessons'});
  await query('INSERT INTO progress(user_id,lesson_id,completed,completed_at) VALUES($1,$2,true,now()) ON CONFLICT(user_id,lesson_id) DO UPDATE SET completed=true,completed_at=now()',[req.user!.id,req.params.id]);
  const courseId=check.rows[0].course_id;
  const counts=await query('SELECT (SELECT count(*) FROM lessons WHERE course_id=$1) total,(SELECT count(*) FROM progress p JOIN lessons l ON l.id=p.lesson_id WHERE p.user_id=$2 AND p.completed AND l.course_id=$1) done',[courseId,req.user!.id]);
  if(Number(counts.rows[0].total)>0 && Number(counts.rows[0].total)===Number(counts.rows[0].done)){
    const code='EDU-'+req.user!.id+'-'+courseId;
    await query('INSERT INTO certificates(user_id,course_id,code) VALUES($1,$2,$3) ON CONFLICT(user_id,course_id) DO NOTHING',[req.user!.id,courseId,code]);
  }
  res.json({success:true,progress:counts.rows[0]});
});
app.get('/api/assessments/sample',auth,(_req,res)=>res.json({title:'JavaScript Fundamentals',questions:[
  {id:1,question:'Which keyword declares a block-scoped variable?',options:['var','let','define','static'],answer:1},
  {id:2,question:'Which method converts JSON text to an object?',options:['JSON.parse()','JSON.stringify()','Object.toJSON()','parse.object()'],answer:0},
  {id:3,question:'Which array method creates a new array by transforming items?',options:['forEach','map','push','pop'],answer:1}
]}));
app.post('/api/assessments/submit',auth,async(req,res)=>{
  const p=z.object({courseId:z.number().int().positive().default(1),answers:z.record(z.number())}).safeParse(req.body);
  if(!p.success)return res.status(400).json({error:'Invalid assessment submission'});
  const key:Record<string,number>={'1':1,'2':0,'3':1}; let score=0; for(const [id,a] of Object.entries(p.data.answers))if(key[id]===a)score++;
  const r=await query('INSERT INTO quiz_attempts(user_id,course_id,score,total,answers) VALUES($1,$2,$3,$4,$5) RETURNING id,score,total,created_at',[req.user!.id,p.data.courseId,score,3,JSON.stringify(p.data.answers)]);
  res.status(201).json({...r.rows[0],percentage:Math.round(score/3*100)});
});
app.post('/api/assignments',auth,allow('admin','instructor','course_author'),async(req,res)=>{
  const p=z.object({courseId:z.number(),title:z.string().min(3),instructions:z.string().min(5),dueDate:z.string().optional()}).safeParse(req.body);
  if(!p.success)return res.status(400).json({error:'Invalid assignment'});
  const r=await query('INSERT INTO assignments(course_id,title,instructions,due_date) VALUES($1,$2,$3,$4) RETURNING *',[p.data.courseId,p.data.title,p.data.instructions,p.data.dueDate||null]); res.status(201).json(r.rows[0]);
});
app.get('/api/assignments',auth,async(req,res)=>{const r=await query(`SELECT a.*,c.title course_title,s.id submission_id,s.status,s.score,s.feedback FROM assignments a JOIN courses c ON c.id=a.course_id LEFT JOIN submissions s ON s.assignment_id=a.id AND s.learner_id=$1 ORDER BY a.id`,[req.user!.id]);res.json(r.rows);});
app.post('/api/assignments/:id/submit',auth,async(req,res)=>{
  const p=z.object({answer:z.string().min(10)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Submission must contain at least 10 characters'});
  try{const r=await query('INSERT INTO submissions(assignment_id,learner_id,answer) VALUES($1,$2,$3) RETURNING *',[req.params.id,req.user!.id,p.data.answer]);res.status(201).json(r.rows[0]);}catch{res.status(409).json({error:'A submission already exists for this assignment'});}
});
app.get('/api/submissions',auth,allow('admin','assessor','instructor'),async(_req,res)=>{const r=await query('SELECT s.*,u.name learner,a.title assignment_title FROM submissions s JOIN users u ON u.id=s.learner_id JOIN assignments a ON a.id=s.assignment_id ORDER BY s.submitted_at DESC');res.json(r.rows);});
app.patch('/api/submissions/:id/grade',auth,allow('admin','assessor','instructor'),async(req,res)=>{
  const p=z.object({score:z.number().min(0).max(100),feedback:z.string().min(2)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Score must be 0–100 and feedback is required'});
  const r=await query("UPDATE submissions SET score=$1,feedback=$2,status='graded' WHERE id=$3 RETURNING *",[p.data.score,p.data.feedback,req.params.id]);if(!r.rowCount)return res.status(404).json({error:'Submission not found'});res.json(r.rows[0]);
});
app.get('/api/certificates',auth,async(req,res)=>{const r=await query('SELECT ce.*,c.title course_title,u.name learner_name FROM certificates ce JOIN courses c ON c.id=ce.course_id JOIN users u ON u.id=ce.user_id WHERE ce.user_id=$1',[req.user!.id]);res.json(r.rows);});
app.get('/api/notifications',auth,async(req,res)=>{const r=await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC',[req.user!.id]);res.json(r.rows);});
app.get('/api/admin/overview',auth,allow('admin'),async(_req,res)=>{
  const [users,courses,enrollments,submissions,audit]=await Promise.all([
    query('SELECT role,count(*)::int count FROM users GROUP BY role'),
    query('SELECT count(*)::int count FROM courses'),
    query('SELECT count(*)::int count FROM enrollments'),
    query("SELECT count(*)::int count FROM submissions WHERE status='submitted'"),
    query('SELECT a.*,u.name actor_name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 12')
  ]);
  res.json({users:users.rows,courses:courses.rows[0].count,enrollments:enrollments.rows[0].count,pendingSubmissions:submissions.rows[0].count,audit:audit.rows});
});
app.get('/api/assistant',auth,async(req,res)=>{
  if(process.env.AI_ENABLED!=='true')return res.json({provider:'mock',answer:`Hi ${req.user!.name}. I can help you navigate EduSphere. Try asking about your enrolled courses, lesson progress, assessments, or certificates. This demo response is not an external AI model.`});
  res.json({provider:process.env.AI_PROVIDER||'mock',answer:'AI provider adapter is configured as a safe placeholder. Add a server-side provider implementation to enable live model responses.'});
});
app.use((err:any,_req:any,res:any,_next:any)=>{console.error(err);res.status(500).json({error:'Unexpected server error'});});
const port=Number(process.env.PORT||4000);
migrate().then(()=>app.listen(port,()=>console.log(`EduSphere API listening on ${port}`))).catch(err=>{console.error('Database migration failed:',err.message);process.exit(1);});
