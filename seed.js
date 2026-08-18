require('dotenv').config();
const { pool } = require('./src/db');
const { hashPassword } = require('./src/auth');

// ---- Change these before running in a shared/production environment ----
const ADMIN_USERNAME = process.env.SEED_ADMIN_USERNAME || 'mohamed.ia';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || '220419@';
// --------------------------------------------------------------------------

const experience = [
  { data: { title: 'Internal Auditor', company: 'Cash for Microfinance – Beltone Financial Holding', type: 'Full-time', workLocation: 'On-site', start: 'Jul 2025', end: '', current: true,
    description: 'Conduct risk-based audits on financing portfolios exceeding EGP 100 million, evaluate internal control systems, and assess compliance with company policies and regulatory requirements.',
    achievements: ['Audited financing portfolios exceeding EGP 100 million', 'Evaluated internal controls across 12+ branches', 'Identified 37+ significant audit findings', 'Improved compliance rates by approximately 30%', 'Reduced recurring control deficiencies by 40%'],
    skills: ['Internal Audit', 'Risk Assessment', 'Internal Controls', 'Compliance', 'Credit Risk', 'Audit Analytics', 'Data Analysis'] }, order: 0 },
  { data: { title: 'Senior Finance & Credit Specialist', company: 'Reefy Micro Project Services – CI Capital', type: 'Full-time', workLocation: 'On-site', start: 'Jul 2024', end: 'Mar 2025', current: false,
    description: 'Conducted financial analysis and credit evaluations for a microfinance portfolio.',
    achievements: ['Managed a portfolio of EGP 1.98 million serving 67 clients', 'Achieved a 100% repayment rate', 'Performed continuous portfolio monitoring', 'Trained and supervised 2 Loan Officers', 'Improved operational efficiency and compliance adherence'],
    skills: ['Credit Risk', 'Financial Analysis', 'Portfolio Management', 'Credit Assessment', 'Compliance', 'Team Supervision'] }, order: 1 },
  { data: { title: 'Finance Specialist', company: 'Tasaheel for Micro, Small and Medium Enterprises', type: 'Full-time', workLocation: 'On-site', start: 'Jun 2023', end: 'Jul 2024', current: false,
    description: 'Managed financing portfolios and the full financing cycle for MSME clients.',
    achievements: ['Managed financing portfolios totaling EGP 3 million', 'Served more than 96 clients', 'Maintained zero delinquency throughout tenure', 'Assessed customer creditworthiness', 'Managed the full financing cycle', 'Conducted field visits to ensure compliance with credit policies'],
    skills: ['Credit Risk', 'Portfolio Management', 'Credit Assessment', 'Financial Analysis', 'Field Audit', 'Compliance'] }, order: 2 }
];

const certifications = [
  ['Strategic Leadership in Internal Auditing', 'IIA Saudi (SAIA)', 'Internal Audit, Risk Management & Governance'],
  ['Root Cause Analysis (RCA)', 'IIA Yemen', 'Internal Audit, Risk Management & Governance'],
  ['Internal Audit & ESG / Sustainability Reporting', 'IIA Yemen & Sudan', 'Ethics, Compliance & ESG'],
  ['Ethics Audit', 'IIA Yemen', 'Ethics, Compliance & ESG'],
  ['Risk-Based Audit Planning', 'IIA Saudi (SAIA)', 'Internal Audit, Risk Management & Governance'],
  ['Internal Auditing & Artificial Intelligence', 'IIA Yemen', 'Data Analytics, Technology & Artificial Intelligence'],
  ['Business Continuity & Organizational Resilience', 'IIA Yemen', 'Business Continuity & Strategic Management'],
  ['Auditing Strategy', 'IIA Sudan (SAIA)', 'Internal Audit, Risk Management & Governance'],
  ['Internal Audit Professional Skills', 'IIA Yemen', 'Internal Audit, Risk Management & Governance'],
  ['Integrated Linkage Between Risk Assessment and Annual Audit Plan', 'IIA Saudi Arabia (SAIA)', 'Internal Audit, Risk Management & Governance'],
  ['Internal Audit Standards & Updates', 'IIA Yemen', 'Internal Audit, Risk Management & Governance'],
  ['Internal Audit Vision 2035', 'IIA Yemen', 'Internal Audit, Risk Management & Governance'],
  ['Data Analysis for Audit-Datx', '', 'Data Analytics, Technology & Artificial Intelligence']
].map(([name, org, cat], i) => ({ data: { name, org, category: cat, date: '', credentialId: '', credentialUrl: '', img: '', skills: [] }, order: i }));

const skills = [
  ['Power BI', 'Data & Analytics'], ['Power Query', 'Data & Analytics'], ['Pivot Tables', 'Data & Analytics'],
  ['Advanced Formulas', 'Data & Analytics'], ['Data Modeling', 'Data & Analytics'], ['KPI Reporting', 'Data & Analytics'],
  ['Business Intelligence', 'Data & Analytics'], ['Audit Analytics', 'Data & Analytics'],
  ['Excel', 'Microsoft Office'], ['PowerPoint', 'Microsoft Office'], ['Word', 'Microsoft Office'], ['Microsoft 365', 'Microsoft Office'],
  ['Risk-Based Auditing', 'Audit & Risk'], ['Internal Controls', 'Audit & Risk'], ['Compliance Monitoring', 'Audit & Risk'], ['Credit Risk Assessment', 'Audit & Risk']
].map(([name, category], i) => ({ data: { name, category }, order: i }));

const projects = [
  { data: { title: 'Audit Findings Dashboard', category: 'Audit Analytics', description: 'A demonstration dashboard concept for tracking audit observations, severity, and remediation status across branches.', kpis: ['Findings by Severity', 'Open vs Closed', 'Avg Resolution Time'], demoData: true }, order: 0 },
  { data: { title: 'Branch Risk Analysis', category: 'Risk Analytics', description: 'A demonstration dashboard concept for comparing risk indicators and control performance across branches.', kpis: ['Risk Score', 'Control Effectiveness', 'Branch Ranking'], demoData: true }, order: 1 },
  { data: { title: 'Portfolio Analysis', category: 'Credit Analytics', description: 'A demonstration dashboard concept for monitoring portfolio size, quality, and distribution.', kpis: ['Portfolio Size', 'Delinquency Rate', 'Client Count'], demoData: true }, order: 2 }
];

const education = [
  { data: { degree: 'Bachelor of Arts', school: 'Zagazig University', location: 'Sharkia, Egypt', start: 'Sep 2017', end: 'Oct 2021', description: '' }, order: 0 }
];

const achievements = [
  ['EGP 100M+', 'Financing Portfolios Audited'], ['12+', 'Branches Audited'], ['37+', 'Significant Audit Findings Identified'],
  ['30%', 'Compliance Improvement'], ['40%', 'Reduction in Recurring Control Deficiencies'], ['100%', 'Repayment Rate Across Managed Portfolios']
].map(([value, label], i) => ({ data: { value, label }, order: i }));

const contactLinks = [
  { data: { type: 'Phone', label: 'Phone', value: '+20 109 922 5003', action: 'tel:+201099225003' }, order: 0 },
  { data: { type: 'Email', label: 'Email', value: 'mohamed.tarek.audit@gmail.com', action: 'mailto:mohamed.tarek.audit@gmail.com' }, order: 1 },
  { data: { type: 'LinkedIn', label: 'LinkedIn', value: 'linkedin.com/in/mtsalem', action: 'https://linkedin.com/in/mtsalem' }, order: 2 },
  { data: { type: 'Location', label: 'Location', value: 'Egypt', action: 'https://www.google.com/maps/search/?api=1&query=Egypt' }, order: 3 },
  { data: { type: 'WhatsApp', label: 'WhatsApp Business', value: '+20 114 660 6823', action: 'https://wa.me/201146606823' }, order: 4 }
];

const settings = {
  profile: {
    name: 'Mohamed Tarek Salem',
    title: 'Internal Auditor | GRC & Risk Management Specialist | Credit Risk Analyst',
    statement: 'I help organizations identify risk, strengthen internal controls, improve compliance, and turn audit insights into actionable business decisions.',
    about: [
      'Internal Auditor with experience in risk-based auditing, internal control evaluation, compliance monitoring, and credit portfolio analysis within the microfinance sector.',
      'My experience combines Internal Audit, Risk Management, Credit Operations, Portfolio Management, Governance, and Data Analytics.',
      'I focus on identifying control weaknesses, assessing operational, financial, and credit risks, and providing practical recommendations that strengthen governance, improve compliance, and reduce organizational risk exposure.',
      'My background in credit operations gives me a practical understanding of how policies, controls, customer behavior, portfolio quality, and operational execution interact in real business environments.'
    ],
    photoUrl: ''
  },
  site: { title: "Mohamed Tarek Salem | Internal Auditor | GRC & Risk Management Specialist", metaDescription: 'Mohamed Tarek Salem is an Internal Auditor specializing in Risk Management, GRC, Credit Risk, Internal Controls, Compliance, and Data Analytics.' },
  cv: { url: '' }
};

async function insertCollection(name, items) {
  for (const item of items) {
    await pool.query(
      `INSERT INTO content_items (collection, data, display_order, published) VALUES ($1,$2,$3,true)`,
      [name, item.data, item.order]
    );
  }
  console.log(`Seeded ${items.length} item(s) into "${name}"`);
}

async function main() {
  const { rows: existingAdmin } = await pool.query('SELECT id FROM admin_users WHERE username = $1', [ADMIN_USERNAME]);
  if (existingAdmin.length === 0) {
    const hash = await hashPassword(ADMIN_PASSWORD);
    await pool.query('INSERT INTO admin_users (username, password_hash) VALUES ($1,$2)', [ADMIN_USERNAME, hash]);
    console.log(`Created admin user "${ADMIN_USERNAME}". Change SEED_ADMIN_PASSWORD env var and re-run to use a different password, or change it later from the Admin Panel.`);
  } else {
    console.log(`Admin user "${ADMIN_USERNAME}" already exists — skipping.`);
  }

  const { rows: existingContent } = await pool.query('SELECT COUNT(*)::int AS c FROM content_items');
  if (existingContent[0].c === 0) {
    await insertCollection('experience', experience);
    await insertCollection('certifications', certifications);
    await insertCollection('skills', skills);
    await insertCollection('projects', projects);
    await insertCollection('education', education);
    await insertCollection('achievements', achievements);
    await insertCollection('contact_links', contactLinks);
  } else {
    console.log('content_items already has data — skipping content seed (safe to run repeatedly).');
  }

  for (const [key, value] of Object.entries(settings)) {
    await pool.query(
      `INSERT INTO website_settings (key, value) VALUES ($1,$2)
       ON CONFLICT (key) DO NOTHING`,
      [key, value]
    );
  }
  console.log('Settings seeded (existing values were not overwritten).');

  await pool.end();
  console.log('Done.');
}

main().catch(e => { console.error(e); process.exit(1); });
