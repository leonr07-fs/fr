import { useEffect, useState } from "react";
import { apiService } from "../../services/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { TrendingDown, TrendingUp, Activity, Calendar, ImageIcon } from "lucide-react";
import { Badge } from "../ui/badge";

interface HistoryRecord {
  id: string;
  fecha: string;
  result: {
    prediction: string;
    confidence: number;
    riskLevel: string;
  };
}

export function AnalysisSection({ user }: { user?: { id?: string } }) {
  const [historyData, setHistoryData] = useState<HistoryRecord[]>([]);
  const [progressData, setProgressData] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      let history: any[] = [];
      if (user?.id) {
        try {
          const data = await apiService.getAnalyses(user.id);
          // Mapear datos de Supabase al formato esperado
          history = (data || []).map((d: any) => ({
            id: d.id,
            fecha: d.fecha,
            result: d.result, // Ya viene como objeto desde Supabase
          }));
        } catch (error) {
          console.error('Error cargando análisis desde Supabase:', error);
          // Fallback a localStorage si falla
          history = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
        }
      } else {
        history = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
      }
      setHistoryData(history);

      // Preparar datos para gráficos de progreso
      const chartData = (history.slice(0, 10).reverse() || []).map((record: any, index: number) => {
        const date = new Date(record.fecha);
        const riskScore = record.result.riskLevel === "bajo" ? 1 : 
                         record.result.riskLevel === "medio" ? 2 : 3;
        
        return {
          fecha: date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
          riesgo: riskScore,
          confianza: record.result.confidence,
          nombre: record.result.prediction
        };
      });

      setProgressData(chartData);
    };

    loadData();

    // Recargar cada 3 segundos para detectar nuevos análisis (tanto Supabase como localStorage)
    const interval = setInterval(() => {
      loadData();
    }, 3000);
    
    return () => {
      clearInterval(interval);
    };
  }, [user]);

  const getOverallTrend = () => {
    if (progressData.length < 2) return null;
    
    const firstRisk = progressData[0].riesgo;
    const lastRisk = progressData[progressData.length - 1].riesgo;
    
    if (lastRisk < firstRisk) {
      return { type: "mejora", icon: TrendingDown, color: "text-green-600", text: "Mejorando" };
    } else if (lastRisk > firstRisk) {
      return { type: "empeora", icon: TrendingUp, color: "text-red-600", text: "Requiere atención" };
    } else {
      return { type: "estable", icon: Activity, color: "text-blue-600", text: "Estable" };
    }
  };

  const trend = getOverallTrend();
  const totalAnalysis = historyData.length;
  const lowRiskCount = historyData.filter(h => h.result.riskLevel === "bajo").length;
  const avgConfidence = historyData.length > 0 
    ? (historyData.reduce((acc, h) => acc + h.result.confidence, 0) / historyData.length).toFixed(1)
    : 0;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom duration-500">
      <div className="animate-in fade-in slide-in-from-left duration-500">
        <h2 className="text-foreground font-semibold text-xl mb-2">
          Progreso del Tratamiento
        </h2>
        <p className="text-muted-foreground">
          Seguimiento visual de tu evolución en el tiempo
        </p>
      </div>

      {historyData.length === 0 ? (
        <Card className="animate-in fade-in scale-in duration-500 delay-100">
          <CardContent className="py-12 text-center">
            <ImageIcon className="mx-auto h-16 w-16 text-muted-foreground mb-4 animate-in fade-in duration-700" />
            <h3 className="text-foreground font-semibold mb-2">
              No hay análisis todavía
            </h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Realiza tu primer análisis de imagen para comenzar a ver tu progreso 
              y seguimiento en el tiempo.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="animate-in fade-in slide-in-from-bottom duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm">Total Análisis</CardTitle>
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{totalAnalysis}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Imágenes analizadas
                </p>
              </CardContent>
            </Card>

            <Card className="animate-in fade-in slide-in-from-bottom duration-300 delay-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm">Resultados Favorables</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{lowRiskCount}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {((lowRiskCount / totalAnalysis) * 100).toFixed(0)}% del total
                </p>
              </CardContent>
            </Card>

            <Card className="animate-in fade-in slide-in-from-bottom duration-300 delay-100">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm">Confianza Promedio</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{avgConfidence}%</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Precisión del análisis
                </p>
              </CardContent>
            </Card>

            <Card className="animate-in fade-in slide-in-from-bottom duration-300 delay-150">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm">Tendencia</CardTitle>
                {trend && <trend.icon className="h-4 w-4 text-muted-foreground" />}
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${trend?.color || "text-foreground"}`}>
                  {trend?.text || "Sin datos"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Estado actual
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Progress Chart */}
          {progressData.length > 0 && (
            <Card className="animate-in fade-in slide-in-from-bottom duration-500 delay-200">
              <CardHeader>
                <CardTitle>Evolución del Nivel de Riesgo</CardTitle>
                <CardDescription>
                  Seguimiento de tus análisis en el tiempo (1: Bajo, 2: Medio, 3: Alto)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={progressData}>
                    <defs>
                      <linearGradient id="colorRiesgo" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="fecha" />
                    <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-card p-3 border border-border rounded-lg shadow-lg">
                              <p className="font-semibold text-foreground">{data.fecha}</p>
                              <p className="text-sm text-muted-foreground">{data.nombre}</p>
                              <p className="text-sm text-foreground">
                                Nivel de riesgo: {data.riesgo === 1 ? "Bajo" : data.riesgo === 2 ? "Medio" : "Alto"}
                              </p>
                              <p className="text-sm text-foreground">Confianza: {data.confianza}%</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="riesgo" 
                      stroke="#4f46e5" 
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorRiesgo)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Confidence Chart */}
          {progressData.length > 0 && (
            <Card className="animate-in fade-in slide-in-from-bottom duration-500 delay-300">
              <CardHeader>
                <CardTitle>Confianza del Análisis</CardTitle>
                <CardDescription>
                  Porcentaje de certeza en cada predicción realizada
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={progressData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="fecha" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-card border border-border rounded-lg shadow-lg p-3">
                              <p className="font-semibold text-foreground">{data.fecha}</p>
                              <p className="text-sm text-muted-foreground">{data.nombre}</p>
                              <p className="text-sm text-foreground">Confianza: {data.confianza}%</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="confianza" 
                      stroke="#06b6d4" 
                      strokeWidth={2}
                      dot={{ fill: "#06b6d4", r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Recent Predictions Summary */}
          <Card className="animate-in fade-in slide-in-from-bottom duration-500 delay-400">
            <CardHeader>
              <CardTitle>Últimos Diagnósticos</CardTitle>
              <CardDescription>
                Resumen de tus análisis más recientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {historyData.slice(0, 5).map((record, index) => {
                  const date = new Date(record.fecha);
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
                    <div key={record.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-accent transition-all duration-200 hover:scale-[1.01] animate-in fade-in slide-in-from-left duration-300" style={{ animationDelay: `${index * 50}ms` }}>
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-foreground">{record.result.prediction}</p>
                          <p className="text-sm text-muted-foreground">
                            {date.toLocaleDateString('es-ES', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-foreground font-medium">{record.result.confidence}%</span>
                        {getRiskBadge(record.result.riskLevel)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
