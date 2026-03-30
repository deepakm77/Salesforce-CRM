const prisma = require('../config/database');

/**
 * Detect potential duplicate leads based on:
 * - Exact email match
 * - Same name + company combination
 * - Same phone number
 */
const detectDuplicates = async (leadData, excludeId = null) => {
  const duplicates = [];
  const whereClause = { id: excludeId ? { not: excludeId } : undefined };

  // Exact email match
  if (leadData.email) {
    const emailMatch = await prisma.lead.findFirst({
      where: { ...whereClause, email: { equals: leadData.email, mode: 'insensitive' } },
      select: { id: true, name: true, email: true, company: true, status: true },
    });
    if (emailMatch) duplicates.push({ ...emailMatch, reason: 'Same email address', confidence: 'HIGH' });
  }

  // Same phone
  if (leadData.phone) {
    const phoneMatch = await prisma.lead.findFirst({
      where: { ...whereClause, phone: leadData.phone },
      select: { id: true, name: true, email: true, company: true, status: true },
    });
    if (phoneMatch && !duplicates.find(d => d.id === phoneMatch.id)) {
      duplicates.push({ ...phoneMatch, reason: 'Same phone number', confidence: 'HIGH' });
    }
  }

  // Same name + company
  if (leadData.name && leadData.company) {
    const nameCompanyMatch = await prisma.lead.findFirst({
      where: {
        ...whereClause,
        name: { equals: leadData.name, mode: 'insensitive' },
        company: { equals: leadData.company, mode: 'insensitive' },
      },
      select: { id: true, name: true, email: true, company: true, status: true },
    });
    if (nameCompanyMatch && !duplicates.find(d => d.id === nameCompanyMatch.id)) {
      duplicates.push({ ...nameCompanyMatch, reason: 'Same name and company', confidence: 'MEDIUM' });
    }
  }

  return duplicates;
};

module.exports = { detectDuplicates };
