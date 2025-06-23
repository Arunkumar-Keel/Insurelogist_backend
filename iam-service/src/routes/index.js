import express from 'express';
import dbCheckMiddleware from '../middlewares/dbCheckMiddleware.js';


const router = express.Router();

router.use(dbCheckMiddleware);

// router.use('/cts', commonRoutes)
// router.use('/auth', authRoutes);
// router.use('/admin', adminRoutes);
// router.use('/staff', staffRoutes);
// router.use('/student', studentsRoutes);
// router.use('/classroom', classroomRoutes);

export default router;