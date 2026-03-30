const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create users
  const adminPass = await bcrypt.hash('admin123', 12);
  const repPass = await bcrypt.hash('rep123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@crm.com' },
    update: {},
    create: { name: 'Alex Admin', email: 'admin@crm.com', password: adminPass, role: 'ADMIN' },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@crm.com' },
    update: {},
    create: { name: 'Morgan Manager', email: 'manager@crm.com', password: repPass, role: 'MANAGER' },
  });

  const rep1 = await prisma.user.upsert({
    where: { email: 'sarah@crm.com' },
    update: {},
    create: { name: 'Sarah Sales', email: 'sarah@crm.com', password: repPass, role: 'SALES_REP' },
  });

  const rep2 = await prisma.user.upsert({
    where: { email: 'tom@crm.com' },
    update: {},
    create: { name: 'Tom Thompson', email: 'tom@crm.com', password: repPass, role: 'SALES_REP' },
  });

  const sources = ['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL_MEDIA', 'TRADE_SHOW'];
  const statuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
  const industries = ['Technology', 'Finance', 'Healthcare', 'Manufacturing', 'Retail', 'Education'];
  const users = [admin, manager, rep1, rep2];

  const companies = [
    'TechCorp Inc', 'Global Finance Ltd', 'HealthPlus', 'ManuFactory', 'RetailGiant',
    'EduLearn', 'DataSystems', 'CloudBase', 'SecureNet', 'SmartLogistics',
    'GreenEnergy', 'FoodTech', 'MediaGroup', 'PropTech', 'AutoSolutions',
  ];

  // Create 40 leads
  for (let i = 0; i < 40; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const source = sources[Math.floor(Math.random() * sources.length)];
    const industry = industries[Math.floor(Math.random() * industries.length)];
    const user = users[Math.floor(Math.random() * users.length)];
    const dealValue = Math.floor(Math.random() * 200000) + 5000;

    const lead = await prisma.lead.create({
      data: {
        name: `Contact ${i + 1}`,
        email: `contact${i + 1}@${companies[i % companies.length].toLowerCase().replace(/\s/g, '')}.com`,
        phone: `+1${Math.floor(Math.random() * 9000000000) + 1000000000}`,
        company: companies[i % companies.length],
        source,
        industry,
        status,
        dealValue,
        leadScore: Math.floor(Math.random() * 60) + 20,
        assignedToId: user.id,
        wonDate: status === 'WON' ? new Date() : null,
        lostDate: status === 'LOST' ? new Date() : null,
        lostReason: status === 'LOST' ? ['Budget constraints', 'Chose competitor', 'No longer interested', 'Timeline mismatch'][Math.floor(Math.random() * 4)] : null,
      },
    });

    // Add status history
    await prisma.statusHistory.create({
      data: { leadId: lead.id, toStatus: status, changedById: user.id },
    });

    // Add interactions
    const interactionTypes = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];
    const numInteractions = Math.floor(Math.random() * 4);
    for (let j = 0; j < numInteractions; j++) {
      await prisma.interaction.create({
        data: {
          leadId: lead.id,
          userId: user.id,
          type: interactionTypes[Math.floor(Math.random() * interactionTypes.length)],
          notes: `Interaction ${j + 1} with ${lead.name}`,
          outcome: ['Positive', 'Neutral', 'Follow up needed'][Math.floor(Math.random() * 3)],
        },
      });
    }
  }

  console.log('✅ Seed complete!');
  console.log('👤 Admin: admin@crm.com / admin123');
  console.log('👤 Manager: manager@crm.com / rep123');
  console.log('👤 Sales Rep: sarah@crm.com / rep123');
}

main().catch(console.error).finally(() => prisma.$disconnect());
