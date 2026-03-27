import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const leads = [
  { name: "Sarah Chen", company: "Stripe", email: "sarah.chen@stripe.com", title: "VP of Engineering", linkedin: "https://linkedin.com/in/sarachen" },
  { name: "Marcus Johnson", company: "Datadog", email: "marcus.j@datadog.com", title: "Head of Sales", linkedin: "https://linkedin.com/in/marcusjohnson" },
  { name: "Emily Rodriguez", company: "Snowflake", email: "e.rodriguez@snowflake.com", title: "Director of Product", linkedin: "https://linkedin.com/in/emilyrodriguez" },
  { name: "James Kim", company: "Figma", email: "james.kim@figma.com", title: "Senior Account Executive", linkedin: "https://linkedin.com/in/jameskim" },
  { name: "Aisha Patel", company: "Notion", email: "aisha.p@notion.so", title: "Growth Lead", linkedin: "https://linkedin.com/in/aishapatel" },
  { name: "David Martinez", company: "Vercel", email: "d.martinez@vercel.com", title: "CTO", linkedin: "https://linkedin.com/in/davidmartinez" },
  { name: "Rachel Thompson", company: "Amplitude", email: "rachel.t@amplitude.com", title: "VP of Marketing", linkedin: "https://linkedin.com/in/rachelthompson" },
  { name: "Alex Wong", company: "Linear", email: "alex.wong@linear.app", title: "Engineering Manager", linkedin: "https://linkedin.com/in/alexwong" },
  { name: "Lisa Park", company: "Retool", email: "lisa.park@retool.com", title: "Head of Partnerships", linkedin: "https://linkedin.com/in/lisapark" },
  { name: "Michael Brown", company: "Supabase", email: "m.brown@supabase.io", title: "Developer Advocate", linkedin: "https://linkedin.com/in/michaelbrown" },
  { name: "Nina Gupta", company: "Loom", email: "nina.gupta@loom.com", title: "Product Manager", linkedin: "https://linkedin.com/in/ninagupta" },
  { name: "Tom O'Brien", company: "Webflow", email: "tom.obrien@webflow.com", title: "Sales Director", linkedin: "https://linkedin.com/in/tomobrien" },
];

async function main() {
  // Only seed if no workspace exists (idempotent)
  const existingWorkspace = await prisma.workspace.findFirst();
  if (existingWorkspace) {
    console.log("Database already seeded, skipping.");
    return;
  }

  const workspace = await prisma.workspace.create({
    data: { name: "My Workspace" },
  });

  const table = await prisma.table.create({
    data: {
      name: "My Leads",
      description: "Prospecting list for Q2 outreach",
      workspaceId: workspace.id,
    },
  });

  const columnDefs = [
    { name: "Name", type: "text", position: 0, width: 180, config: "{}" },
    { name: "Company", type: "text", position: 1, width: 150, config: "{}" },
    { name: "Email", type: "email", position: 2, width: 220, config: "{}" },
    { name: "Title", type: "text", position: 3, width: 200, config: "{}" },
    { name: "LinkedIn", type: "url", position: 4, width: 200, config: "{}" },
  ];

  const columns = await Promise.all(
    columnDefs.map((col) =>
      prisma.column.create({ data: { ...col, tableId: table.id } })
    )
  );

  for (let i = 0; i < leads.length; i++) {
    const lead = leads[i];
    const row = await prisma.row.create({
      data: { position: i, tableId: table.id },
    });

    const values = [lead.name, lead.company, lead.email, lead.title, lead.linkedin];
    await Promise.all(
      columns.map((col, j) =>
        prisma.cell.create({
          data: { value: values[j], status: "idle", rowId: row.id, columnId: col.id },
        })
      )
    );
  }

  console.log(`Seeded: 1 workspace, 1 table, ${columnDefs.length} columns, ${leads.length} rows`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
