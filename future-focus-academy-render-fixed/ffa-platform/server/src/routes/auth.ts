import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db.js';
const router = Router();
const registerSchema = z.object({ name:z.string().min(2).max(100), email:z.string().email(), phone:z.string().optional(), password:z.string().min(8), school:z.string().optional(), level:z.enum(['OL','AL','TVEE_INTERMEDIATE','TVEE_ADVANCED','OTHER']), academicYear:z.string().optional() });
router.post('/register', async (req,res) => {
 const parsed = registerSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({error:'Please check your registration details', details:parsed.error.flatten()});
 const data = parsed.data; const email = data.email.toLowerCase();
 if (await prisma.user.findUnique({where:{email}})) return res.status(409).json({error:'An account with this email already exists'});
 const year = new Date().getFullYear(); const prefix = data.level === 'TVEE_INTERMEDIATE' || data.level === 'TVEE_ADVANCED' ? 'TVEE' : data.level;
 const user = await prisma.$transaction(async tx => {
  const counterKey = `${prefix}-${year}`;
  const counter = await tx.studentIdCounter.upsert({where:{key:counterKey},create:{key:counterKey,value:1},update:{value:{increment:1}}});
  const studentId = `FFA-${prefix}-${year}-${String(counter.value).padStart(4,'0')}`;
  const created = await tx.user.create({data:{name:data.name,email,phone:data.phone,passwordHash:await bcrypt.hash(data.password,12),school:data.school,level:data.level,academicYear:data.academicYear,studentId,role:'STUDENT',status:'PENDING'}});
  const admins = await tx.user.findMany({where:{role:'ADMIN',status:'ACTIVE'},select:{id:true}});
  if (admins.length) await tx.notification.createMany({data:admins.map(a=>({userId:a.id,title:'New student registration',body:`${created.name} (${studentId}) is awaiting approval.`,type:'REGISTRATION' as const}))});
  return created;
 });
 res.status(201).json({message:'Registration received. Your account will be available after administrator approval.',studentId:user.studentId});
});
router.post('/login', async (req,res) => {
 const schema=z.object({email:z.string().email(),password:z.string().min(1)}); const p=schema.safeParse(req.body); if(!p.success)return res.status(400).json({error:'Enter a valid email and password'});
 const user=await prisma.user.findUnique({where:{email:p.data.email.toLowerCase()}});
 if(!user || !(await bcrypt.compare(p.data.password,user.passwordHash))) return res.status(401).json({error:'Incorrect email or password'});
 if(user.status==='PENDING') return res.status(403).json({error:'Your registration is awaiting administrator approval.'});
 if(user.status!=='ACTIVE') return res.status(403).json({error:'This account is currently unavailable. Contact FFA support.'});
 const token=jwt.sign({sub:user.id},process.env.JWT_SECRET!,{expiresIn:'12h'});
 res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role,studentId:user.studentId,level:user.level}});
});
export default router;
