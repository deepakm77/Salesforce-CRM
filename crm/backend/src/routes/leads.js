const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getLeads, getKanbanLeads, getLeadById, createLead,
  updateLead, deleteLead, importLeads, updateLeadStatus,
} = require('../controllers/leadController');

const storage = multer.diskStorage({
  destination: 'uploads/imports/',
  filename: (req, file, cb) => cb(null, `import-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authenticate);

router.get('/', getLeads);
router.get('/kanban', getKanbanLeads);
router.get('/:id', getLeadById);
router.post('/', createLead);
router.put('/:id', updateLead);
router.patch('/:id/status', updateLeadStatus);
router.delete('/:id', authorize('ADMIN', 'MANAGER'), deleteLead);
router.post('/import', upload.single('file'), importLeads);

module.exports = router;
