const express = require('express');
const meetingRouter = express.Router();
const analyticsRouter = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getMeetings, createMeeting, updateMeeting, deleteMeeting } = require('../controllers/userController');
const { getPipelineData, getSummary, getSourcePerformance, getTeamPerformance, getWinLossAnalysis, exportReport } = require('../controllers/analyticsController');

meetingRouter.use(authenticate);
meetingRouter.get('/', getMeetings);
meetingRouter.post('/', createMeeting);
meetingRouter.put('/:id', updateMeeting);
meetingRouter.delete('/:id', deleteMeeting);

analyticsRouter.use(authenticate);
analyticsRouter.get('/summary', getSummary);
analyticsRouter.get('/pipeline', getPipelineData);
analyticsRouter.get('/source-performance', getSourcePerformance);
analyticsRouter.get('/team-performance', authorize('ADMIN', 'MANAGER'), getTeamPerformance);
analyticsRouter.get('/win-loss', getWinLossAnalysis);
analyticsRouter.get('/export', exportReport);

module.exports = { meetingRouter, analyticsRouter };
