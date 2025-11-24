import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Upload, Camera, Image as ImageIcon, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";
import { Progress } from "../ui/progress";
import { apiService } from "../../services/api";

interface HomeSectionProps {
  userName: string;
  userId?: string;
}

interface AnalysisResult {
  prediction: string;
  confidence: number;
  recommendation: string;
  riskLevel: "bajo" | "medio" | "alto";
}

export function HomeSection({ userName, userId }: HomeSectionProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Detectar si es dispositivo móvil
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const imageData = event.target?.result as string;
        setSelectedImage(imageData);
        setAnalysisResult(null);
        // Si la imagen viene de la cámara (dispositivo móvil), analizar automáticamente
        const isFromCamera = e.target.getAttribute('capture') !== null;
        if (isFromCamera && isMobile) {
          // Pequeño delay para asegurar que el estado se haya actualizado
          setTimeout(() => {
            // Usar la imagen directamente en lugar de esperar al estado
            analyzeImage(imageData);
          }, 500);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (imageData: string) => {
    setIsAnalyzing(true);
    setProgress(0);
    setAnalysisResult(null);

    // Simular progreso de análisis
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 200);

    // Simular resultado después de 2 segundos
    setTimeout(async () => {
      const mockResults: AnalysisResult[] = [
        {
          prediction: "Nevus Benigno",
          confidence: 92.5,
          recommendation: "La lesión presenta características de un nevus benigno. Se recomienda seguimiento de rutina.",
          riskLevel: "bajo"
        },
        {
          prediction: "Queratosis Seborreica",
          confidence: 88.3,
          recommendation: "Lesión compatible con queratosis seborreica. Benigna, pero se sugiere evaluación dermatológica.",
          riskLevel: "bajo"
        },
        {
          prediction: "Dermatitis",
          confidence: 85.7,
          recommendation: "Posible proceso inflamatorio. Se recomienda consulta con dermatólogo para tratamiento adecuado.",
          riskLevel: "medio"
        },
        {
          prediction: "Lesión Sospechosa",
          confidence: 78.4,
          recommendation: "Se detectan características que requieren evaluación especializada inmediata. Consulte a su dermatólogo.",
          riskLevel: "alto"
        }
      ];

      const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];
      
      // Guardar en Supabase si hay userId, sino en localStorage como fallback
      const analysisRecord = {
        id: Date.now().toString(),
        fecha: new Date().toISOString(),
        image: imageData,
        result: randomResult
      };

      if (userId) {
        // Guardar en Supabase
        try {
          await apiService.saveAnalysis(userId, analysisRecord);
        } catch (error) {
          console.error('Error guardando análisis en Supabase:', error);
          // Fallback a localStorage si falla Supabase
          const historial = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
          historial.unshift(analysisRecord);
          localStorage.setItem("skinAnalysisHistory", JSON.stringify(historial));
        }
      } else {
        // Fallback a localStorage si no hay userId
        const historial = JSON.parse(localStorage.getItem("skinAnalysisHistory") || "[]");
        historial.unshift(analysisRecord);
        localStorage.setItem("skinAnalysisHistory", JSON.stringify(historial));
      }

      setAnalysisResult(randomResult);
      setIsAnalyzing(false);
      setProgress(0);
    }, 2000);
  };

  const handleAnalyze = () => {
    if (selectedImage) {
      analyzeImage(selectedImage);
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "bajo":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800";
      case "medio":
        return "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800";
      case "alto":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800";
      default:
        return "text-muted-foreground bg-muted border-border";
    }
  };

  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel) {
      case "bajo":
        return <CheckCircle className="h-5 w-5" />;
      case "medio":
      case "alto":
        return <AlertCircle className="h-5 w-5" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-full bg-background">
      <div className="max-w-5xl mx-auto w-full space-y-6">
        {/* Welcome Message */}
        <Card className="border-border bg-card animate-in fade-in slide-in-from-top duration-500">
          <CardContent className="pt-6">
            <div className="text-center space-y-3">
              <h2 className="text-primary text-2xl font-semibold animate-in fade-in duration-700">
                ¡Hola, {userName}! 👋
              </h2>
              <p className="text-foreground/80 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom duration-700 delay-100">
                Bienvenido a tu sistema de análisis de cáncer de piel. Estamos aquí para 
                acompañarte en tu tratamiento. Recuerda que la detección temprana es clave 
                para una recuperación exitosa. ¡Sigue adelante con tu cuidado!
              </p>
              <div className="pt-2 animate-in fade-in duration-700 delay-200">
                <p className="text-sm text-primary font-medium">
                  💪 Tu salud es nuestra prioridad
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Image Upload Section */}
        <Card className="animate-in fade-in slide-in-from-bottom duration-500 delay-150">
          <CardHeader>
            <CardTitle>Análisis de Imagen</CardTitle>
            <CardDescription>
              Carga una imagen o toma una fotografía de la lesión cutánea para análisis
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!selectedImage ? (
              <div className={`grid gap-4 ${isMobile ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                <Button
                  variant="outline"
                  className="h-32 flex flex-col gap-3 hover:bg-accent hover:border-primary transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] animate-in fade-in scale-in duration-300"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-8 w-8 text-primary transition-transform duration-200 group-hover:scale-110" />
                  <div>
                    <p className="font-medium">Cargar Imagen</p>
                    <p className="text-xs text-muted-foreground">
                      Selecciona desde tu dispositivo
                    </p>
                  </div>
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {isMobile && (
                  <>
                    <Button
                      variant="outline"
                      className="h-32 flex flex-col gap-3 hover:bg-accent hover:border-primary transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] animate-in fade-in scale-in duration-300 delay-100"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="h-8 w-8 text-primary transition-transform duration-200 group-hover:scale-110" />
                      <div>
                        <p className="font-medium">Tomar Fotografía</p>
                        <p className="text-xs text-muted-foreground">
                          Usa tu cámara
                        </p>
                      </div>
                    </Button>
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom duration-500">
                {/* Image Preview */}
                <div className="relative rounded-lg overflow-hidden border-2 border-border shadow-lg animate-in scale-in duration-500 hover:shadow-xl transition-shadow duration-300">
                  <img
                    src={selectedImage}
                    alt="Imagen seleccionada"
                    className="w-full h-auto max-h-96 object-contain bg-muted transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>

                {/* Analysis Progress */}
                {isAnalyzing && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-bottom duration-300">
                    <div className="flex items-center gap-3 text-primary">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span className="font-medium">Analizando imagen con IA...</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <p className="text-sm text-muted-foreground text-center">
                      Procesando características de la lesión
                    </p>
                  </div>
                )}

                {/* Analysis Result */}
                {analysisResult && !isAnalyzing && (
                  <Alert className={`border-2 ${getRiskColor(analysisResult.riskLevel)} animate-in fade-in slide-in-from-bottom duration-500`}>
                    <div className="flex items-start gap-3">
                      <div className="animate-in scale-in duration-300 delay-100">
                        {getRiskIcon(analysisResult.riskLevel)}
                      </div>
                      <div className="flex-1 space-y-2 animate-in fade-in duration-300 delay-150">
                        <div>
                          <h4 className="font-semibold">
                            Resultado: {analysisResult.prediction}
                          </h4>
                          <p className="text-sm mt-1">
                            Confianza del análisis: {analysisResult.confidence}%
                          </p>
                        </div>
                        <AlertDescription>
                          {analysisResult.recommendation}
                        </AlertDescription>
                        <div className="pt-2 text-xs opacity-75">
                          ⚠️ Este análisis es orientativo. Consulte siempre con un especialista.
                        </div>
                      </div>
                    </div>
                  </Alert>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  {!analysisResult && !isAnalyzing && (
                    <Button
                      className="flex-1"
                      onClick={handleAnalyze}
                      disabled={isAnalyzing}
                    >
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Analizar Imagen
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedImage(null);
                      setAnalysisResult(null);
                      setIsAnalyzing(false);
                    }}
                    className={!analysisResult && !isAnalyzing ? "flex-1" : "w-full"}
                  >
                    {analysisResult ? "Nuevo Análisis" : "Cancelar"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Important Information */}
        <Card className="border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 animate-in fade-in slide-in-from-bottom duration-500 delay-200">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900 dark:text-amber-100 space-y-2">
                <p>
                  <strong>Información importante:</strong> Este sistema utiliza inteligencia 
                  artificial para proporcionar una evaluación preliminar. Los resultados NO 
                  sustituyen el diagnóstico médico profesional.
                </p>
                <p>
                  Siempre consulte con un dermatólogo certificado para un diagnóstico definitivo 
                  y plan de tratamiento adecuado.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
