import 'dotenv/config';
import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js'; import apiRoutes from './routes/api.js';
const app=express();
app.use(helmet()); app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'})); app.use(express.json({limit:'1mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,limit:250,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(_req,res)=>res.json({status:'ok',service:'FFA API'})); app.use('/api/auth',authRoutes); app.use('/api',apiRoutes);
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{console.error(err);res.status(500).json({error:'An unexpected server error occurred'})});
const port=Number(process.env.PORT||4000);app.listen(port,()=>console.log(`FFA API listening on ${port}`));
