const prisma = require('../config/database');
const { calculateLeadScore } = require('../utils/leadScore');
const { detectDuplicates } = require('../utils/duplicateDetection');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const fs = require('fs');

// GET /api/leads - List with filters and pagination
const getLeads = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 20, status, source, assignedTo, search,
      industry, minScore, maxScore, sortBy = 'createdAt', sortOrder = 'desc',
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (req.user.role === 'SALES_REP') where.assignedToId = req.user.id;
    if (status) where.status = status;
    if (source) where.source = source;
    if (assignedTo) where.assignedToId = assignedTo;
    if (industry) where.industry = { contains: industry, mode: 'insensitive' };
    if (minScore) where.leadScore = { ...where.leadScore, gte: parseInt(minScore) };
    if (maxScore) where.leadScore = { ...where.leadScore, lte: parseInt(maxScore) };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { [sortBy]: sortOrder },
        include: {
          assignedTo: { select: { id: true, name: true, avatar: true } },
          _count: { select: { interactions: true, meetings: true } },
        },
      }),
      prisma.lead.count({ where }),
    ]);

    res.json({
      success: true,
      data: leads,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/leads/kanban - Grouped by status
const getKanbanLeads = async (req, res, next) => {
  try {
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};

    const leads = await prisma.lead.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true, avatar: true } },
        _count: { select: { interactions: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const statuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
    const kanban = {};
    statuses.forEach(s => (kanban[s] = []));
    leads.forEach(lead => kanban[lead.status]?.push(lead));

    res.json({ success: true, data: kanban });
  } catch (error) {
    next(error);
  }
};

// GET /api/leads/:id
const getLeadById = async (req, res, next) => {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, avatar: true } },
        interactions: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        meetings: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { startTime: 'desc' },
        },
        documents: true,
        reminders: {
          where: { isDone: false },
          include: { user: { select: { id: true, name: true } } },
          orderBy: { dueDate: 'asc' },
        },
        statusHistory: { orderBy: { changedAt: 'desc' }, take: 20 },
      },
    });

    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

    res.json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// POST /api/leads
const createLead = async (req, res, next) => {
  try {
    const { name, company, email, phone, source, industry, status, dealValue, notes, assignedToId, tags } = req.body;

    // Check duplicates
    const duplicates = await detectDuplicates({ name, email, phone, company });
    if (duplicates.length > 0 && !req.body.forceSave) {
      return res.status(409).json({
        success: false,
        message: 'Potential duplicate leads detected',
        duplicates,
        code: 'DUPLICATE_DETECTED',
      });
    }

    const leadScore = calculateLeadScore({ name, email, phone, company, source, industry, dealValue });

    const lead = await prisma.lead.create({
      data: {
        name, company, email, phone,
        source: source || 'WEBSITE',
        industry, dealValue: dealValue ? parseFloat(dealValue) : null,
        status: status || 'NEW',
        notes, leadScore,
        tags: tags || [],
        assignedToId: assignedToId || req.user.id,
      },
      include: { assignedTo: { select: { id: true, name: true } } },
    });

    // Log status history
    await prisma.statusHistory.create({
      data: { leadId: lead.id, toStatus: lead.status, changedById: req.user.id },
    });

    // Log activity
    await prisma.activityLog.create({
      data: { leadId: lead.id, userId: req.user.id, action: 'LEAD_CREATED', details: { name, email } },
    });

    res.status(201).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// PUT /api/leads/:id
const updateLead = async (req, res, next) => {
  try {
    const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Lead not found' });

    const updateData = { ...req.body };
    if (updateData.dealValue) updateData.dealValue = parseFloat(updateData.dealValue);

    // Recalculate score if relevant fields changed
    const scoreFields = ['source', 'industry', 'dealValue', 'email', 'phone', 'company', 'name'];
    if (scoreFields.some(f => updateData[f] !== undefined)) {
      updateData.leadScore = calculateLeadScore({ ...existing, ...updateData });
    }

    // Track status change
    if (updateData.status && updateData.status !== existing.status) {
      await prisma.statusHistory.create({
        data: { leadId: existing.id, fromStatus: existing.status, toStatus: updateData.status, changedById: req.user.id },
      });

      if (updateData.status === 'WON') updateData.wonDate = new Date();
      if (updateData.status === 'LOST') updateData.lostDate = new Date();
    }

    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: updateData,
      include: { assignedTo: { select: { id: true, name: true } } },
    });

    await prisma.activityLog.create({
      data: { leadId: lead.id, userId: req.user.id, action: 'LEAD_UPDATED', details: { changes: Object.keys(updateData) } },
    });

    res.json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/leads/:id
const deleteLead = async (req, res, next) => {
  try {
    await prisma.lead.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// POST /api/leads/import - CSV/Excel bulk import
const importLeads = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const filePath = req.file.path;
    const ext = req.file.originalname.split('.').pop().toLowerCase();
    let rows = [];

    if (ext === 'csv') {
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', row => rows.push(row))
          .on('end', resolve)
          .on('error', reject);
      });
    } else if (['xlsx', 'xls'].includes(ext)) {
      const workbook = XLSX.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet);
    } else {
      return res.status(400).json({ success: false, message: 'Unsupported file format' });
    }

    const results = { success: 0, failed: 0, duplicates: 0, errors: [] };

    for (const row of rows) {
      try {
        const leadData = {
          name: row.name || row.Name,
          email: row.email || row.Email,
          phone: row.phone || row.Phone || null,
          company: row.company || row.Company || null,
          industry: row.industry || row.Industry || null,
          source: (row.source || row.Source || 'OTHER').toUpperCase(),
          dealValue: row.deal_value || row['Deal Value'] ? parseFloat(row.deal_value || row['Deal Value']) : null,
        };

        if (!leadData.name || !leadData.email) {
          results.failed++;
          results.errors.push(`Row missing name or email: ${JSON.stringify(row)}`);
          continue;
        }

        const dups = await detectDuplicates(leadData);
        if (dups.length > 0) { results.duplicates++; continue; }

        leadData.leadScore = calculateLeadScore(leadData);
        leadData.assignedToId = req.user.id;

        await prisma.lead.create({ data: leadData });
        results.success++;
      } catch (err) {
        results.failed++;
        results.errors.push(err.message);
      }
    }

    fs.unlinkSync(filePath);
    res.json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};

// PUT /api/leads/:id/status - Quick status update (for kanban drag/drop)
const updateLeadStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const existing = await prisma.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Lead not found' });

    await prisma.statusHistory.create({
      data: { leadId: existing.id, fromStatus: existing.status, toStatus: status, changedById: req.user.id },
    });

    const updateData = { status };
    if (status === 'WON') updateData.wonDate = new Date();
    if (status === 'LOST') updateData.lostDate = new Date();

    const lead = await prisma.lead.update({ where: { id: req.params.id }, data: updateData });
    res.json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeads, getKanbanLeads, getLeadById, createLead, updateLead, deleteLead, importLeads, updateLeadStatus };
