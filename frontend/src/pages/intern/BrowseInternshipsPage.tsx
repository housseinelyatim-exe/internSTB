import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import * as internshipsApi from "@/api/internships";
import { ProjectStatus } from "@/api/types";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
      <h1 className="text-2xl font-semibold">Parcourir les stages</h1>

      <Input
        placeholder="Rechercher un stage par titre, compétence ou département..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {isLoading && <p className="text-muted-foreground">Chargement des stages...</p>}

      {!isLoading && filtered.length === 0 && (
        <p className="text-muted-foreground">Aucun stage ouvert ne correspond à votre recherche.</p>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((internship) => (
          <div key={internship.id} className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">Ouvert</Badge>
              <span className="text-xs text-muted-foreground">
                Publié le {new Date(internship.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h3 className="font-semibold">{internship.title}</h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">{internship.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {internship.requiredSkills.slice(0, 3).map((skill) => (
                <Badge key={skill} variant="outline">
                  {skill}
                </Badge>
              ))}
            </div>
            <div className="mt-auto flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground">Capacité : {internship.capacity}</span>
              <Button size="sm" asChild>
                <Link to={`/internships/${internship.id}`}>Voir et postuler</Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
