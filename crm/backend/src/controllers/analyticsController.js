const prisma = require('../config/database');
const XLSX = require('xlsx');

// GET /api/analytics/pipeline
const getPipelineData = async (req, res, next) => {
  try {
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};

    const statuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];

    const stageData = await Promise.all(
      statuses.map(async (status) => {
        const leads = await prisma.lead.findMany({
          where: { ...where, status },
          select: { id: true, dealValue: true, createdAt: true, wonDate: true, lostDate: true },
        });

        const totalValue = leads.reduce((sum, l) => sum + (l.dealValue || 0), 0);

        // Avg time in stage: time between entry and now (or won/lost date)
        const avgTimeInStage = leads.length > 0
          ? leads.reduce((sum, l) => {
              const end = l.wonDate || l.lostDate || new Date();
              return sum + (end - l.createdAt);
            }, 0) / leads.length / (1000 * 60 * 60 * 24) // days
          : 0;

        return { status, count: leads.length, totalValue, avgTimeInStage: Math.round(avgTimeInStage) };
      })
    );

    // Conversion rates between stages
    const conversions = [];
    for (let i = 0; i < statuses.length - 1; i++) {
      const from = stageData[i];
      const to = stageData[i + 1];
      const rate = from.count > 0 ? Math.round((to.count / from.count) * 100) : 0;
      conversions.push({ from: from.status, to: to.status, rate });
    }

    res.json({ success: true, data: { stages: stageData, conversions } });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/summary
const getSummary = async (req, res, next) => {
  try {
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [totalLeads, wonThisMonth, wonLastMonth, activeLeads, lostLeads, totalRevenue] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.count({ where: { ...where, status: 'WON', wonDate: { gte: startOfMonth } } }),
      prisma.lead.count({ where: { ...where, status: 'WON', wonDate: { gte: startOfLastMonth, lte: endOfLastMonth } } }),
      prisma.lead.count({ where: { ...where, status: { notIn: ['WON', 'LOST'] } } }),
      prisma.lead.count({ where: { ...where, status: 'LOST' } }),
      prisma.lead.aggregate({ where: { ...where, status: 'WON' }, _sum: { dealValue: true } }),
    ]);

    const winRate = (totalLeads > 0) ? Math.round((wonThisMonth / (wonThisMonth + lostLeads)) * 100) : 0;
    const monthGrowth = wonLastMonth > 0 ? Math.round(((wonThisMonth - wonLastMonth) / wonLastMonth) * 100) : 0;

    res.json({
      success: true,
      data: {
        totalLeads, wonThisMonth, wonLastMonth, activeLeads, lostLeads,
        totalRevenue: totalRevenue._sum.dealValue || 0,
        winRate, monthGrowth,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/source-performance
const getSourcePerformance = async (req, res, next) => {
  try {
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};

    const sources = ['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL_MEDIA', 'TRADE_SHOW', 'OTHER'];

    const data = await Promise.all(
      sources.map(async (source) => {
        const [total, won, lost] = await Promise.all([
          prisma.lead.count({ where: { ...where, source } }),
          prisma.lead.count({ where: { ...where, source, status: 'WON' } }),
          prisma.lead.count({ where: { ...where, source, status: 'LOST' } }),
        ]);
        const revenue = await prisma.lead.aggregate({
          where: { ...where, source, status: 'WON' },
          _sum: { dealValue: true },
        });
        return {
          source,
          total, won, lost,
          winRate: total > 0 ? Math.round((won / total) * 100) : 0,
          revenue: revenue._sum.dealValue || 0,
        };
      })
    );

    res.json({ success: true, data: data.filter(d => d.total > 0) });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/team-performance
const getTeamPerformance = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, role: true },
    });

    const performance = await Promise.all(
      users.map(async (user) => {
        const [totalLeads, wonLeads, interactions] = await Promise.all([
          prisma.lead.count({ where: { assignedToId: user.id } }),
          prisma.lead.count({ where: { assignedToId: user.id, status: 'WON' } }),
          prisma.interaction.count({ where: { userId: user.id } }),
        ]);
        const revenue = await prisma.lead.aggregate({
          where: { assignedToId: user.id, status: 'WON' },
          _sum: { dealValue: true },
        });
        return {
          ...user,
          totalLeads, wonLeads, interactions,
          winRate: totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0,
          revenue: revenue._sum.dealValue || 0,
        };
      })
    );

    const sorted = performance.sort((a, b) => b.revenue - a.revenue);
    res.json({ success: true, data: sorted });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/win-loss
const getWinLossAnalysis = async (req, res, next) => {
  try {
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};

    const [wonLeads, lostLeads] = await Promise.all([
      prisma.lead.findMany({ where: { ...where, status: 'WON' }, select: { industry: true, source: true, dealValue: true } }),
      prisma.lead.findMany({ where: { ...where, status: 'LOST' }, select: { industry: true, source: true, lostReason: true } }),
    ]);

    // Group by industry
    const byIndustry = {};
    [...wonLeads, ...lostLeads].forEach(lead => {
      const industry = lead.industry || 'Unknown';
      if (!byIndustry[industry]) byIndustry[industry] = { won: 0, lost: 0 };
    });
    wonLeads.forEach(l => { const ind = l.industry || 'Unknown'; if (byIndustry[ind]) byIndustry[ind].won++; });
    lostLeads.forEach(l => { const ind = l.industry || 'Unknown'; if (byIndustry[ind]) byIndustry[ind].lost++; });

    // Lost reasons
    const reasonCounts = {};
    lostLeads.forEach(l => {
      const reason = l.lostReason || 'Not specified';
      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        totalWon: wonLeads.length,
        totalLost: lostLeads.length,
        byIndustry,
        lostReasons: Object.entries(reasonCounts).map(([reason, count]) => ({ reason, count })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/analytics/export - Export to Excel
const exportReport = async (req, res, next) => {
  try {
    const { type = 'leads' } = req.query;
    const where = req.user.role === 'SALES_REP' ? { assignedToId: req.user.id } : {};

    let data = [];
    let sheetName = 'Report';

    if (type === 'leads') {
      const leads = await prisma.lead.findMany({
        where,
        include: { assignedTo: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      });
      data = leads.map(l => ({
        Name: l.name, Company: l.company, Email: l.email, Phone: l.phone,
        Status: l.status, Source: l.source, Industry: l.industry,
        'Lead Score': l.leadScore, 'Deal Value': l.dealValue,
        'Assigned To': l.assignedTo?.name, 'Created At': l.createdAt.toISOString().split('T')[0],
      }));
      sheetName = 'Leads';
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${Date.now()}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

module.exports = { getPipelineData, getSummary, getSourcePerformance, getTeamPerformance, getWinLossAnalysis, exportReport };
