const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getUsers, getUserById, createUser, updateUser, deleteUser, getActivityLog } = require('../controllers/userController');

router.use(authenticate);
router.get('/', getUsers);
router.get('/activity-log', getActivityLog);
router.get('/:id', getUserById);
router.post('/', authorize('ADMIN'), createUser);
router.put('/:id', authorize('ADMIN'), updateUser);
router.delete('/:id', authorize('ADMIN'), deleteUser);

module.exports = router;
