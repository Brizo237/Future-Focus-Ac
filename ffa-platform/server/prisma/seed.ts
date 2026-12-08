import 'dotenv/config'; import bcrypt from 'bcryptjs'; import { PrismaClient } from '@prisma/client';
const prisma=new PrismaClient();
async function main(){const email=process.env.BOOTSTRAP_ADMIN_EMAIL,password=process.env.BOOTSTRAP_ADMIN_PASSWORD;if(!email||!password){console.log('Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD in .env');return;}const passwordHash=await bcrypt.hash(password,12);await prisma.user.upsert({where:{email},update:{},create:{name:'FFA Administrator',email,passwordHash,role:'ADMIN',status:'ACTIVE'}});console.log(`Administrator account ensured for ${email}`)}
main().finally(()=>prisma.$disconnect());
