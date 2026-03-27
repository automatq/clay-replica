export interface TableTemplate {
  id: string;
  name: string;
  description: string;
  category: "sales" | "marketing" | "research" | "recruiting";
  columns: {
    name: string;
    type: string;
    width?: number;
    config?: Record<string, unknown>;
  }[];
  sampleData?: Record<string, string>[];
}

export const templates: TableTemplate[] = [
  {
    id: "outbound-prospecting",
    name: "Outbound Prospecting",
    description: "Build a targeted outreach list with enriched contact data",
    category: "sales",
    columns: [
      { name: "Name", type: "text", width: 180 },
      { name: "Company", type: "text", width: 150 },
      { name: "Title", type: "text", width: 200 },
      { name: "Email", type: "enrichment", width: 220, config: { providerId: "email-finder", inputMapping: {} } },
      { name: "Phone", type: "enrichment", width: 180, config: { providerId: "phone-finder", inputMapping: {} } },
      { name: "LinkedIn", type: "enrichment", width: 200, config: { providerId: "linkedin-lookup", inputMapping: {} } },
    ],
    sampleData: [
      { Name: "Jane Smith", Company: "Acme Corp", Title: "VP of Sales" },
      { Name: "John Doe", Company: "TechStart", Title: "Head of Growth" },
      { Name: "Lisa Wang", Company: "DataFlow", Title: "CTO" },
    ],
  },
  {
    id: "company-research",
    name: "Company Research",
    description: "Research companies with AI-powered enrichment",
    category: "research",
    columns: [
      { name: "Company", type: "text", width: 180 },
      { name: "Website", type: "url", width: 200 },
      { name: "Company Info", type: "enrichment", width: 300, config: { providerId: "company-info", inputMapping: {} } },
      { name: "AI Summary", type: "ai_agent", width: 350, config: { providerId: "ai-research", inputMapping: {} } },
    ],
    sampleData: [
      { Company: "Stripe", Website: "https://stripe.com" },
      { Company: "Figma", Website: "https://figma.com" },
      { Company: "Notion", Website: "https://notion.so" },
    ],
  },
  {
    id: "job-change-alerts",
    name: "Job Change Alerts",
    description: "Track job changes across your target accounts",
    category: "sales",
    columns: [
      { name: "Name", type: "text", width: 180 },
      { name: "Current Company", type: "text", width: 180 },
      { name: "Title", type: "text", width: 200 },
      { name: "Job Changes", type: "enrichment", width: 300, config: { providerId: "job-changes", inputMapping: {} } },
      { name: "LinkedIn", type: "url", width: 200 },
    ],
    sampleData: [
      { Name: "Alex Turner", "Current Company": "Salesforce", Title: "VP Engineering" },
      { Name: "Maria Garcia", "Current Company": "HubSpot", Title: "Director of Product" },
    ],
  },
  {
    id: "recruiting-pipeline",
    name: "Recruiting Pipeline",
    description: "Track candidates with contact enrichment",
    category: "recruiting",
    columns: [
      { name: "Candidate", type: "text", width: 180 },
      { name: "Current Role", type: "text", width: 200 },
      { name: "Company", type: "text", width: 150 },
      { name: "Email", type: "email", width: 220 },
      { name: "LinkedIn", type: "url", width: 200 },
      { name: "Status", type: "select", width: 140, config: { options: ["New", "Contacted", "Screening", "Interview", "Offer", "Hired"] } },
    ],
  },
  {
    id: "account-scoring",
    name: "Account Scoring",
    description: "Score and prioritize target accounts with enriched data",
    category: "marketing",
    columns: [
      { name: "Company", type: "text", width: 180 },
      { name: "Domain", type: "url", width: 180 },
      { name: "Company Info", type: "enrichment", width: 300, config: { providerId: "company-info", inputMapping: {} } },
      { name: "Score", type: "number", width: 100 },
      { name: "Notes", type: "text", width: 250 },
    ],
    sampleData: [
      { Company: "Vercel", Domain: "https://vercel.com", Score: "85", Notes: "Strong ICP fit" },
      { Company: "Linear", Domain: "https://linear.app", Score: "72", Notes: "Growing fast" },
    ],
  },
];

export function getTemplate(id: string): TableTemplate | undefined {
  return templates.find((t) => t.id === id);
}
