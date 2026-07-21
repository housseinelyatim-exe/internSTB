import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { CalendarDays, Search, SearchX, Users } from "lucide-react";
import * as internshipsApi from "@/api/internships";
import { ProjectStatus } from "@/api/types";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { InternshipCardSkeleton } from "@/components/InternshipCardSkeleton";

export function BrowseInternshipsPage() {
  const [search, setSearch] = useState("");

  const { data: internships, isLoading } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  const filtered = useMemo(() => {
    const openOnly = (internships ?? []).filter((i) => i.status === ProjectStatus.Open);
    if (!search.trim()) return openOnly;
    const q = search.toLowerCase();
    return openOnly.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.requiredSkills.some((s) => s.toLowerCase().includes(q)),
    );
  }, [internships, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Parcourir les stages</h1>
        <p className="mt-1 text-muted-foreground">
          Découvrez les projets ouverts et postulez à ceux qui correspondent à vos compétences.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Rechercher un stage par titre, compétence ou département..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <InternshipCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <EmptyState
          icon={SearchX}
          title="Aucun stage trouvé"
          description="Aucun stage ouvert ne correspond à votre recherche. Essayez d'autres mots-clés ou revenez plus tard."
        />
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((internship) => (
          <div
            key={internship.id}
            className="group flex flex-col gap-3 rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <Badge className="border-transparent bg-emerald-100 text-emerald-800">Ouvert</Badge>
              <span className="text-xs text-muted-foreground">
                Publié le {new Date(internship.createdAt).toLocaleDateString("fr-FR")}
              </span>
            </div>
            <h3 className="font-semibold transition-colors group-hover:text-primary">
              {internship.title}
            </h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">{internship.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {internship.requiredSkills.slice(0, 3).map((skill) => (
                <Badge key={skill} variant="outline">
                  {skill}
                </Badge>
              ))}
              {internship.requiredSkills.length > 3 && (
                <Badge variant="outline">+{internship.requiredSkills.length - 3}</Badge>
              )}
            </div>
            <div className="mt-auto space-y-3 pt-2">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {internship.capacity} place{internship.capacity > 1 ? "s" : ""}
                </span>
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Clôture le {new Date(internship.deadline).toLocaleDateString("fr-FR")}
                </span>
              </div>
              <Button size="sm" className="w-full" asChild>
                <Link to={`/internships/${internship.id}`}>Voir et postuler</Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
