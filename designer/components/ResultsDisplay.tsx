
import React from 'react';
import { OptimizationResult } from '../types';
import { Card } from './common/Card';

interface ResultsDisplayProps {
  result: OptimizationResult | null;
}

const MetricItem: React.FC<{ label: string; value: string; unit?: string; isHeader?: boolean }> = ({ label, value, unit, isHeader }) => (
  <div className={`flex justify-between items-baseline py-2 ${!isHeader && 'border-t border-slate-700'}`}>
    <span className="text-slate-400">{label}</span>
    <span className="font-mono font-semibold text-cyan-300">{value} <span className="text-xs text-slate-500">{unit}</span></span>
  </div>
);

export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result }) => {
  if (!result) {
    return null;
  }

  const { bestDesignParams, predictedPerformance, validatedPerformance } = result;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card title="Optimized Parameters">
        <MetricItem label="Channel Width" value={bestDesignParams.channel_width.toFixed(2)} unit="µm" isHeader/>
        <MetricItem label="Channel Height" value={bestDesignParams.channel_height.toFixed(2)} unit="µm" />
        <MetricItem label="Pillar Diameter" value={bestDesignParams.pillar_diameter.toFixed(2)} unit="µm" />
        <MetricItem label="Pillar Spacing X" value={bestDesignParams.pillar_spacing_x.toFixed(2)} unit="µm" />
        <MetricItem label="Pillar Spacing Y" value={bestDesignParams.pillar_spacing_y.toFixed(2)} unit="µm" />
        <MetricItem label="Pillar Rows" value={bestDesignParams.num_pillar_rows.toString()} />
        <MetricItem label="Pillar Columns" value={bestDesignParams.num_pillar_cols.toString()} />
        <MetricItem label="Flow Rate" value={bestDesignParams.inlet_flow_rate.toFixed(2)} unit="mL/hr"/>
        <MetricItem label="Hematocrit" value={(bestDesignParams.blood_hematocrit * 100).toFixed(1)} unit="%"/>
      </Card>
      <Card title="Predicted Performance">
         <MetricItem label="Plasma Purity" value={predictedPerformance.plasma_purity.toFixed(4)} isHeader/>
         <MetricItem label="Plasma Recovery" value={predictedPerformance.plasma_recovery.toFixed(4)} />
         <MetricItem label="Pressure Drop" value={predictedPerformance.pressure_drop_kPa.toFixed(4)} unit="kPa" />
      </Card>
      <Card title="Validated Performance">
        <MetricItem label="Plasma Purity" value={validatedPerformance.plasma_purity.toFixed(4)} isHeader/>
        <MetricItem label="Plasma Recovery" value={validatedPerformance.plasma_recovery.toFixed(4)} />
        <MetricItem label="Pressure Drop" value={validatedPerformance.pressure_drop_kPa.toFixed(4)} unit="kPa"/>
      </Card>
    </div>
  );
};
