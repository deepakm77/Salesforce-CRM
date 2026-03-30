/**
 * Auto-calculates lead score (0-100) based on:
 * - Completeness of profile data
 * - Source quality
 * - Deal value
 * - Industry
 */
const calculateLeadScore = (leadData) => {
  let score = 0;

  // Profile completeness (30 points)
  if (leadData.name) score += 5;
  if (leadData.email) score += 10;
  if (leadData.phone) score += 5;
  if (leadData.company) score += 5;
  if (leadData.industry) score += 5;

  // Source quality (25 points)
  const sourceScores = {
    REFERRAL: 25,
    TRADE_SHOW: 20,
    WEBSITE: 15,
    EMAIL_CAMPAIGN: 12,
    SOCIAL_MEDIA: 10,
    COLD_CALL: 8,
    OTHER: 5,
  };
  score += sourceScores[leadData.source] || 5;

  // Deal value (25 points)
  if (leadData.dealValue) {
    if (leadData.dealValue >= 100000) score += 25;
    else if (leadData.dealValue >= 50000) score += 20;
    else if (leadData.dealValue >= 10000) score += 15;
    else if (leadData.dealValue >= 1000) score += 10;
    else score += 5;
  }

  // Industry (20 points)
  const highValueIndustries = ['Technology', 'Finance', 'Healthcare', 'Manufacturing'];
  const mediumValueIndustries = ['Retail', 'Education', 'Real Estate', 'Consulting'];
  if (leadData.industry && highValueIndustries.includes(leadData.industry)) score += 20;
  else if (leadData.industry && mediumValueIndustries.includes(leadData.industry)) score += 12;
  else if (leadData.industry) score += 6;

  return Math.min(100, score);
};

module.exports = { calculateLeadScore };
