const prisma = require('../config/database');
const bcrypt = require('bcryptjs');

// Meeting Controller
const getMeetings = async (req, res, next) => {
  try {
    const { leadId, upcoming } = req.query;
    const where = {};

    if (req.user.role === 'SALES_REP') where.userId = req.user.id;
    if (leadId) where.leadId = leadId;
    if (upcoming === 'true') where.startTime = { gte: new Date() };

    const meetings = await prisma.meeting.findMany({
      where,
      include: {
        lead: { select: { id: true, name: true, company: true } },
        user: { select: { id: true, name: true } },
      },
      orderBy: { startTime: 'asc' },
    });

    res.json({ success: true, data: meetings });
  } catch (error) {
    next(error);
  }
};

const createMeeting = async (req, res, next) => {
  try {
    const { leadId, title, description, startTime, endTime, platform } = req.body;

    // Generate meeting link placeholder (in production, integrate Zoom/Google Meet API)
    const meetingLink = platform === 'zoom'
      ? `https://zoom.us/j/${Math.random().toString(36).substr(2, 9)}`
      : `https://meet.google.com/${Math.random().toString(36).substr(2, 9)}`;

    const meeting = await prisma.meeting.create({
      data: { leadId, userId: req.user.id, title, description, startTime: new Date(startTime), endTime: new Date(endTime), platform, meetingLink },
      include: { lead: { select: { id: true, name: true } } },
    });

    res.status(201).json({ success: true, data: meeting });
  } catch (error) {
    next(error);
  }
};

const updateMeeting = async (req, res, next) => {
  try {
    const meeting = await prisma.meeting.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: meeting });
  } catch (error) {
    next(error);
  }
};

const deleteMeeting = async (req, res, next) => {
  try {
    await prisma.meeting.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Meeting deleted' });
  } catch (error) {
    next(error);
  }
};

// User Controller
const getUsers = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true,
        _count: { select: { leads: true, interactions: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true,
        _count: { select: { leads: true, interactions: true, meetings: true } } },
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { password, ...updateData } = req.body;
    if (password) updateData.password = await bcrypt.hash(password, 12);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true, message: 'User deactivated' });
  } catch (error) {
    next(error);
  }
};

const getActivityLog = async (req, res, next) => {
  try {
    const { userId, leadId } = req.query;
    const where = {};
    if (userId) where.userId = userId;
    if (leadId) where.leadId = leadId;

    const logs = await prisma.activityLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        lead: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMeetings, createMeeting, updateMeeting, deleteMeeting,
  getUsers, getUserById, createUser, updateUser, deleteUser, getActivityLog,
};
