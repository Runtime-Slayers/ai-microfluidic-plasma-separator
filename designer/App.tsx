import React from 'react';
import { useState, useCallback } from 'react';
import { OptimizerControl } from './components/OptimizerControl';
import { ResultsDisplay } from './components/ResultsDisplay';
import { PerformanceCharts } from './components/PerformanceCharts';
import { GeminiAnalysis } from './components/GeminiAnalysis';
import { InteractiveSimulation } from './components/InteractiveSimulation';
import { runOptimization, mockSurrogateModel, testUnderVaryingConditions } from './services/optimizationService';
import { generateDesignRationale } from './services/geminiService';
import { OptimizationResult, TestConditionResult } from './types';

const App: React.FC = () => {
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [optimizationProgress, setOptimizationProgress] = useState<number>(0);
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null);
  const [testResults, setTestResults] = useState<TestConditionResult[]>([]);
  
  const [isGeneratingAnalysis, setIsGeneratingAnalysis] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const handleStartOptimization = useCallback(async () => {
    setIsOptimizing(true);
    setOptimizationResult(null);
    setTestResults([]);
    setAnalysis(null);
    setOptimizationProgress(0);

    try {
      const { bestDesignParams, predictedPerformance } = await runOptimization(1000, (progress) => {
        setOptimizationProgress(progress);
      });
      
      // Simulate validation with a higher complexity mock CFD run
      const validatedPerformance = mockSurrogateModel(bestDesignParams, 2.0);
      const finalResult = { bestDesignParams, predictedPerformance, validatedPerformance };
      setOptimizationResult(finalResult);
      
      const varyingConditionResults = testUnderVaryingConditions(bestDesignParams);
      setTestResults(varyingConditionResults);

      // Trigger Gemini Analysis
      setIsGeneratingAnalysis(true);
      const rationale = await generateDesignRationale(bestDesignParams, validatedPerformance);
      setAnalysis(rationale);
      setIsGeneratingAnalysis(false);

    } catch (error) {
      console.error("Optimization failed:", error);
      // Here you could set an error state to show in the UI
    } finally {
      setIsOptimizing(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 lg:p-8">
        <div 
            className="absolute top-0 left-0 w-full h-full bg-cover bg-center opacity-10" 
            style={{backgroundImage: "url('https://picsum.photos/seed/microfluidics/1920/1080')", filter: 'blur(4px) grayscale(50%)'}}>
        </div>
        <main className="container mx-auto max-w-7xl relative z-10 space-y-8">
            <header className="text-center py-6">
                <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-500">
                    AI-Driven Microfluidic Plasma Separator Optimizer
                </h1>
                <p className="mt-4 text-lg text-slate-400 max-w-3xl mx-auto">
                    Leveraging AI to accelerate the design and optimization of next-generation biomedical devices.
                </p>
            </header>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="lg:col-span-1">
                    <OptimizerControl 
                        isOptimizing={isOptimizing} 
                        onStart={handleStartOptimization}
                        progress={optimizationProgress}
                    />
                </div>
                 <div className="lg:col-span-2 h-full">
                    <InteractiveSimulation 
                        params={optimizationResult?.bestDesignParams ?? null} 
                        performance={optimizationResult?.validatedPerformance ?? null}
                    />
                </div>
            </section>

            {optimizationResult && (
                <>
                    <section>
                       <ResultsDisplay result={optimizationResult} />
                    </section>
                    <section>
                        <GeminiAnalysis analysis={analysis} isLoading={isGeneratingAnalysis} />
                    </section>
                    <section>
                       <PerformanceCharts data={testResults} />
                    </section>
                </>
            )}

            <footer className="text-center text-slate-500 py-6 text-sm">
                <p>Powered by React, Tailwind CSS, and Gemini AI.</p>
                <p>This is a conceptual tool. Designs and performance metrics are simulated.</p>
            </footer>
        </main>
    </div>
  );
};

export default App;
