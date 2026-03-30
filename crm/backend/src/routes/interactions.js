const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getInteractions, createInteraction, updateInteraction, deleteInteraction } = require('../controllers/interactionController');

router.use(authenticate);
router.get('/', getInteractions);
router.post('/', createInteraction);
router.put('/:id', updateInteraction);
router.delete('/:id', deleteInteraction);

module.exports = router;
