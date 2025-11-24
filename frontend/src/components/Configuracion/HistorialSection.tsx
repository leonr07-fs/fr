import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { apiService } from "../../services/api";
import { Search, Calendar, Image as ImageIcon, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Button } from "../ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../ui/alert-dialog";

interface HistorialRecord {
  id: string;
  fecha: string;
  image: string;
  result: {
    prediction: string;
    confidence: number;
    recommendation: string;
    riskLevel: "bajo" | "medio" | "alto";
  };
}

export function HistorialSection({ user }: { user?: { id?: string } }) {
  const [historial, setHistorial] = useState<HistorialRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRisk, setFilterRisk] = useState<string>("todos");
  const [selectedImage, setSelectedImage] = useState<HistorialRecord | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadHistorial = async () => {
      if (user?.id) {
        setLoading(true);
        try {
          const data = await apiService.getAnalyses(user.id);
          const mapped = (data || []).map((d: any) => ({
            id: d.id,
            fecha: d.fecha,
            image: d.image,
            result: d.result,
          }));
          setHistorial(mapped);
        } catch (error) {
          console.error('Error cargando historial desde Supabase:', error);
          // Fallback a localStorage si falla
          const data = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
          setHistorial(data);
        }
        setLoading(false);
      } else {
        // Fallback a localStorage si no hay userId
        const data = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
        setHistorial(data);
      }
    };

    loadHistorial();

    // Recargar cada 3 segundos si hay userId (para detectar nuevos análisis)
    let interval: NodeJS.Timeout | null = null;
    if (user?.id) {
      interval = setInterval(() => {
        loadHistorial();
      }, 3000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    if (user?.id) {
      const ok = await apiService.deleteAnalysis(id, user.id);
      if (ok) {
        setHistorial(prev => prev.filter(r => r.id !== id));
        if (selectedImage?.id === id) {
          setSelectedImage(null);
        }
      } else {
        console.error('Error al eliminar análisis de Supabase');
      }
    } else {
      // Fallback a localStorage
      const updated = historial.filter(record => record.id !== id);
      localStorage.setItem("skinAnalysisHistory", JSON.stringify(updated));
      setHistorial(updated);
      if (selectedImage?.id === id) {
        setSelectedImage(null);
      }
    }
  };

  const handleClearAll = async () => {
    if (user?.id) {
      const ok = await apiService.deleteAllAnalyses(user.id);
      if (ok) {
        setHistorial([]);
        setSelectedImage(null);
        // También limpiar filtros
        setSearchTerm("");
        setFilterRisk("todos");
      } else {
        console.error('Error al eliminar todos los análisis de Supabase');
      }
    } else {
      // Fallback a localStorage
      localStorage.setItem("skinAnalysisHistory", "[]");
      setHistorial([]);
      setSelectedImage(null);
      // También limpiar filtros
      setSearchTerm("");
      setFilterRisk("todos");
    }
  };

  const filteredHistorial = historial.filter((record) => {
    const matchesSearch =
      record.result.prediction.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.result.recommendation.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = filterRisk === "todos" || record.result.riskLevel === filterRisk;

    return matchesSearch && matchesRisk;
  });

  const getRiskBadge = (level: string) => {
    switch (level) {
      case "bajo":
        return <Badge className="bg-green-100 dark:bg-green-950/50 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800">Bajo Riesgo</Badge>;
      case "medio":
        return <Badge className="bg-yellow-100 dark:bg-yellow-950/50 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800">Riesgo Medio</Badge>;
      case "alto":
        return <Badge className="bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800">Alto Riesgo</Badge>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="animate-in fade-in slide-in-from-left duration-500">
          <h2 className="text-foreground font-semibold text-xl mb-2">
            Historial de Análisis
          </h2>
          <p className="text-muted-foreground">
            Registro completo de todas tus imágenes analizadas
          </p>
        </div>
        {historial.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 animate-in fade-in slide-in-from-right duration-500">
                <Trash2 className="mr-2 h-4 w-4" />
                Limpiar Historial
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar todo el historial?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción eliminará permanentemente todos los análisis guardados. 
                  No se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleClearAll}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Sí, eliminar todo
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Filters */}
      <Card className="animate-in fade-in slide-in-from-bottom duration-500 delay-100">
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Busca y filtra tus análisis anteriores
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por diagnóstico..."
                className="pl-10 transition-all duration-200 focus:ring-2 focus:ring-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select value={filterRisk} onValueChange={setFilterRisk}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por nivel de riesgo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los niveles</SelectItem>
                <SelectItem value="bajo">Bajo Riesgo</SelectItem>
                <SelectItem value="medio">Riesgo Medio</SelectItem>
                <SelectItem value="alto">Alto Riesgo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* History List */}
      {filteredHistorial.length === 0 ? (
        <Card className="animate-in fade-in scale-in duration-500 delay-200">
          <CardContent className="py-12 text-center">
            <ImageIcon className="mx-auto h-16 w-16 text-muted-foreground mb-4 animate-in fade-in duration-700" />
            <h3 className="text-foreground font-semibold mb-2">
              {historial.length === 0 ? "No hay análisis registrados" : "No se encontraron resultados"}
            </h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              {historial.length === 0 
                ? "Realiza tu primer análisis de imagen para comenzar a construir tu historial médico."
                : "Intenta ajustar los filtros de búsqueda."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Records List */}
          <div className="space-y-4">
            {filteredHistorial.map((record, index) => {
              const date = new Date(record.fecha);
              return (
                <Card 
                  key={record.id} 
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] animate-in fade-in slide-in-from-left duration-300 ${
                    selectedImage?.id === record.id ? "ring-2 ring-primary shadow-lg" : ""
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => setSelectedImage(record)}
                >
                  <CardContent className="pt-6">
                    <div className="flex gap-4">
                      {/* Thumbnail */}
                      <div className="flex-shrink-0">
                        <img
                          src={record.image}
                          alt="Análisis"
                          className="w-20 h-20 object-cover rounded-lg border-2 border-border transition-all duration-200 hover:scale-105"
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-medium text-foreground">
                            {record.result.prediction}
                          </h4>
                          {getRiskBadge(record.result.riskLevel)}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Confianza: {record.result.confidence}%
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {date.toLocaleDateString('es-ES', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Detail View */}
          <div className="lg:sticky lg:top-6 h-fit">
            {selectedImage ? (
              <Card className="animate-in fade-in slide-in-from-right duration-500">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>Detalles del Análisis</CardTitle>
                      <CardDescription>
                        {new Date(selectedImage.fecha).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </CardDescription>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 transition-all">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Eliminar este análisis?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción eliminará permanentemente este registro del historial.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(selectedImage.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image */}
                  <div className="rounded-lg overflow-hidden border-2 border-border shadow-md animate-in scale-in duration-300">
                    <img
                      src={selectedImage.image}
                      alt="Análisis detallado"
                      className="w-full h-auto object-contain bg-muted"
                    />
                  </div>

                  {/* Results */}
                  <div className="space-y-3 animate-in fade-in slide-in-from-bottom duration-300 delay-100">
                    <div>
                      <label className="text-sm text-muted-foreground">Diagnóstico</label>
                      <p className="font-medium text-foreground">{selectedImage.result.prediction}</p>
                    </div>

                    <div>
                      <label className="text-sm text-muted-foreground">Nivel de Riesgo</label>
                      <div className="mt-1">
                        {getRiskBadge(selectedImage.result.riskLevel)}
                      </div>
                    </div>

                    <div>
                      <label className="text-sm text-muted-foreground">Confianza del Análisis</label>
                      <p className="font-medium text-foreground">{selectedImage.result.confidence}%</p>
                    </div>

                    <div>
                      <label className="text-sm text-muted-foreground">Recomendación</label>
                      <p className="text-sm mt-1 text-foreground bg-muted p-3 rounded-lg">
                        {selectedImage.result.recommendation}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border">
                      <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
                        ⚠️ Recuerda: Este análisis es orientativo. Siempre consulta con un 
                        dermatólogo certificado para diagnóstico y tratamiento definitivo.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="animate-in fade-in duration-300">
                <CardContent className="py-12 text-center">
                  <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Selecciona un análisis para ver los detalles
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
