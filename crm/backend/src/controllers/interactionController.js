const prisma = require('../config/database');

const getInteractions = async (req, res, next) => {
  try {
    const { leadId } = req.query;
    const where = leadId ? { leadId } : (req.user.role === 'SALES_REP' ? { userId: req.user.id } : {});

    const interactions = await prisma.interaction.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, avatar: true } },
        lead: { select: { id: true, name: true, company: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, data: interactions });
  } catch (error) {
    next(error);
  }
};

const createInteraction = async (req, res, next) => {
  try {
    const { leadId, type, subject, notes, duration, outcome } = req.body;

    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

    const interaction = await prisma.interaction.create({
      data: { leadId, userId: req.user.id, type, subject, notes, duration, outcome },
      include: { user: { select: { id: true, name: true } } },
    });

    // Update last contacted date
    await prisma.lead.update({
      where: { id: leadId },
      data: { lastContactedAt: new Date() },
    });

    // Log activity
    await prisma.activityLog.create({
      data: { leadId, userId: req.user.id, action: `INTERACTION_${type}`, details: { subject, outcome } },
    });

    res.status(201).json({ success: true, data: interaction });
  } catch (error) {
    next(error);
  }
};

const updateInteraction = async (req, res, next) => {
  try {
    const interaction = await prisma.interaction.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ success: true, data: interaction });
  } catch (error) {
    next(error);
  }
};

const deleteInteraction = async (req, res, next) => {
  try {
    await prisma.interaction.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Interaction deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getInteractions, createInteraction, updateInteraction, deleteInteraction };
