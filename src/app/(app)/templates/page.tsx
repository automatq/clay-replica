"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutTemplate,
  Target,
  Search,
  Building2,
  Users,
  BarChart3,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { templates, type TableTemplate } from "@/lib/templates";

const categoryIcons: Record<string, React.ReactNode> = {
  sales: <Target className="h-5 w-5" />,
  research: <Search className="h-5 w-5" />,
  marketing: <BarChart3 className="h-5 w-5" />,
  recruiting: <Users className="h-5 w-5" />,
};

const categoryColors: Record<string, string> = {
  sales: "bg-blue-100 text-blue-700",
  research: "bg-purple-100 text-purple-700",
  marketing: "bg-orange-100 text-orange-700",
  recruiting: "bg-green-100 text-green-700",
};

export default function TemplatesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  const useTemplate = async (template: TableTemplate) => {
    setLoading(template.id);
    try {
      const res = await fetch("/api/tables/from-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: template.id }),
      });
      if (res.ok) {
        const table = await res.json();
        router.push(`/table/${table.id}`);
      }
    } finally {
      setLoading(null);
    }
  };

  const categories = ["all", "sales", "research", "marketing", "recruiting"];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Templates</h1>
        <p className="mt-1 text-muted-foreground">
          Start with a pre-built table to accelerate your workflow.
        </p>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="mb-6">
          {categories.map((cat) => (
            <TabsTrigger key={cat} value={cat} className="capitalize">
              {cat}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((cat) => (
          <TabsContent key={cat} value={cat}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {templates
                .filter((t) => cat === "all" || t.category === cat)
                .map((template) => (
                  <div
                    key={template.id}
                    className="group flex flex-col rounded-lg border bg-white p-5 transition-all hover:border-[#C6F135] hover:shadow-md"
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${categoryColors[template.category]}`}>
                        {categoryIcons[template.category]}
                      </div>
                      <div>
                        <h3 className="font-semibold">{template.name}</h3>
                        <Badge variant="secondary" className="mt-0.5 text-[10px] capitalize">
                          {template.category}
                        </Badge>
                      </div>
                    </div>
                    <p className="mb-4 flex-1 text-sm text-muted-foreground">
                      {template.description}
                    </p>
                    <div className="mb-3 flex flex-wrap gap-1">
                      {template.columns.map((col) => (
                        <span
                          key={col.name}
                          className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {col.name}
                        </span>
                      ))}
                    </div>
                    <Button
                      size="sm"
                      className="w-full gap-2"
                      onClick={() => useTemplate(template)}
                      disabled={loading === template.id}
                    >
                      {loading === template.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Use Template
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
