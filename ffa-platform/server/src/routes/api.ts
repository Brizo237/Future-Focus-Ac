import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { allow, authenticate, type AuthRequest } from '../auth.js';
const router=Router(); router.use(authenticate);
router.get('/me',async(req:AuthRequest,res)=>{const user=await prisma.user.findUnique({where:{id:req.user!.id},select:{id:true,name:true,email:true,phone:true,role:true,status:true,studentId:true,school:true,level:true,academicYear:true,createdAt:true}});res.json(user)});
router.get('/dashboard',async(req:AuthRequest,res)=>{
 const id=req.user!.id, role=req.user!.role;
 if(role==='ADMIN') { const [students,teachers,pending,subjects,courses,announcements]=await Promise.all([prisma.user.count({where:{role:'STUDENT',status:'ACTIVE'}}),prisma.user.count({where:{role:'TEACHER',status:'ACTIVE'}}),prisma.user.count({where:{role:'STUDENT',status:'PENDING'}}),prisma.subject.count(),prisma.course.count(),prisma.announcement.findMany({take:5,orderBy:{createdAt:'desc'}})]); return res.json({stats:{students,teachers,pending,subjects,courses},announcements}); }
 if(role==='TEACHER'){const [assigned,resources,assignments]=await Promise.all([prisma.teacherSubject.count({where:{teacherId:id}}),prisma.resource.count({where:{uploadedById:id}}),prisma.assignment.count({where:{creatorId:id}})]);return res.json({stats:{assignedSubjects:assigned,resources,assignments}})}
 const [user,subjects,announcements,events,assignments,streak,points,notifications]=await Promise.all([
  prisma.user.findUnique({where:{id},select:{name:true,studentId:true,level:true,school:true}}),
  prisma.studentSubject.findMany({where:{studentId:id},include:{subject:true}}),
  prisma.announcement.findMany({where:{published:true},orderBy:{createdAt:'desc'},take:5}),
  prisma.timetableEvent.findMany({where:{startsAt:{gte:new Date()}},orderBy:{startsAt:'asc'},take:5}),
  prisma.assignment.findMany({orderBy:{createdAt:'desc'},take:5}),
  prisma.streak.findUnique({where:{userId:id}}),
  prisma.pointTransaction.aggregate({where:{userId:id},_sum:{amount:true}}),
  prisma.notification.findMany({where:{userId:id},orderBy:{createdAt:'desc'},take:5})
 ]);
 res.json({user,subjects:subjects.map(s=>s.subject),announcements,events,assignments,streak,points:points._sum.amount??0,notifications});
});
router.get('/admin/registrations',allow('ADMIN'),async(_req,res)=>{const rows=await prisma.user.findMany({where:{role:'STUDENT',status:'PENDING'},select:{id:true,name:true,email:true,studentId:true,level:true,school:true,createdAt:true},orderBy:{createdAt:'asc'}});res.json(rows)});
router.post('/admin/registrations/:id/approve',allow('ADMIN'),async(req:AuthRequest,res)=>{const user=await prisma.user.update({where:{id:req.params.id},data:{status:'ACTIVE'}});await prisma.notification.create({data:{userId:user.id,title:'Your FFA account is approved',body:`Welcome to Future Focus Academy, ${user.name}. You can now sign in.`,type:'REGISTRATION'}});await prisma.auditLog.create({data:{actorId:req.user!.id,action:'APPROVE_STUDENT',targetType:'User',targetId:user.id}});res.json({message:'Student approved'})});
router.get('/subjects',async(_req,res)=>res.json(await prisma.subject.findMany({orderBy:{name:'asc'}})));
router.post('/subjects',allow('ADMIN'),async(req,res)=>{const p=z.object({name:z.string().min(2),code:z.string().optional(),level:z.enum(['OL','AL','TVEE_INTERMEDIATE','TVEE_ADVANCED','OTHER']),description:z.string().optional()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid subject details'});res.status(201).json(await prisma.subject.create({data:p.data}))});
router.get('/announcements',async(_req,res)=>res.json(await prisma.announcement.findMany({where:{published:true},orderBy:{createdAt:'desc'}})));
router.post('/announcements',allow('ADMIN','TEACHER'),async(req:AuthRequest,res)=>{const p=z.object({title:z.string().min(3),body:z.string().min(3),sourceName:z.string().optional(),sourceUrl:z.string().url().optional(),published:z.boolean().default(true)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid announcement'});const item=await prisma.announcement.create({data:{...p.data,authorId:req.user!.id}});res.status(201).json(item)});
router.get('/notifications',async(req:AuthRequest,res)=>res.json(await prisma.notification.findMany({where:{userId:req.user!.id},orderBy:{createdAt:'desc'},take:50})));
router.patch('/notifications/:id/read',async(req:AuthRequest,res)=>{const item=await prisma.notification.updateMany({where:{id:req.params.id,userId:req.user!.id},data:{readAt:new Date()}});res.json({updated:item.count})});
router.post('/assignments',allow('TEACHER','ADMIN'),async(req:AuthRequest,res)=>{const p=z.object({title:z.string().min(3),instructions:z.string().min(3),subjectName:z.string().min(2),dueAt:z.string().datetime().optional()}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid assignment'});const item=await prisma.assignment.create({data:{...p.data,dueAt:p.data.dueAt?new Date(p.data.dueAt):undefined,creatorId:req.user!.id}});res.status(201).json(item)});
router.post('/assignments/:id/submit',allow('STUDENT'),async(req:AuthRequest,res)=>{const p=z.object({answerText:z.string().optional(),fileUrl:z.string().url().optional()}).refine(v=>v.answerText||v.fileUrl).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Provide an answer or file link'});const item=await prisma.submission.upsert({where:{assignmentId_studentId:{assignmentId:req.params.id,studentId:req.user!.id}},create:{...p.data,assignmentId:req.params.id,studentId:req.user!.id},update:{...p.data,submittedAt:new Date()}});res.status(201).json(item)});
export default router;
