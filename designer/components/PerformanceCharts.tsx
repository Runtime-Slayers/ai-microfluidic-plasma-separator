
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TestConditionResult } from '../types';
import { Card } from './common/Card';
import { ChartIcon } from './common/Icons';

interface PerformanceChartsProps {
  data: TestConditionResult[];
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-600 p-3 rounded-md shadow-lg text-sm">
        <p className="label font-bold text-slate-300">{`Flow Rate : ${label} mL/hr`}</p>
        {payload.map((pld: any) => (
          <div key={pld.dataKey} style={{ color: pld.color }}>
            {`Hct ${pld.payload.hematocrit.toFixed(2)}: ${pld.value.toFixed(3)}`}
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const PerformanceChart: React.FC<{
  // FIX: Changed data type from any[] to TestConditionResult[] to fix type error.
  data: TestConditionResult[];
  xKey: string;
  yKey: string;
  title: string;
  xLabel: string;
  yLabel: string;
}> = ({ data, xKey, yKey, title, xLabel, yLabel }) => {

    const hematocritLevels = [...new Set(data.map(item => item.hematocrit))];
    const colors = ['#22d3ee', '#67e8f9', '#a5f3fc', '#ecfeff', '#f0f9ff'];

    return (
        <Card title={title}>
            <div style={{ width: '100%', height: 300 }}>
                 <ResponsiveContainer>
                    <LineChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey={xKey} stroke="#94a3b8" label={{ value: xLabel, position: 'insideBottom', offset: -15, fill: '#94a3b8'}} />
                        <YAxis stroke="#94a3b8" domain={['dataMin', 'auto']} tickFormatter={(tick) => tick.toFixed(3)} label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: '#94a3b8' }}/>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        {hematocritLevels.map((hct, index) => (
                             <Line 
                                key={hct}
                                type="monotone" 
                                data={data.filter(d => d.hematocrit === hct)}
                                dataKey={yKey} 
                                name={`Hct ${hct.toFixed(2)}`}
                                stroke={colors[index % colors.length]} 
                                strokeWidth={2}
                                dot={{r: 4}}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </Card>
    )
}

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({ data }) => {
  if (!data || data.length === 0) {
     return (
        <Card title="Performance Analysis" className="flex items-center justify-center h-full">
            <div className="text-center text-slate-500">
                <ChartIcon className="w-16 h-16 mx-auto mb-4 text-slate-600"/>
                <p>Performance analysis charts will appear here after optimization.</p>
            </div>
        </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
       <PerformanceChart data={data} xKey="flow_rate" yKey="plasma_purity" title="Plasma Purity vs. Flow Rate" xLabel="Inlet Flow Rate (mL/hr)" yLabel="Plasma Purity" />
       <PerformanceChart data={data} xKey="flow_rate" yKey="plasma_recovery" title="Plasma Recovery vs. Flow Rate" xLabel="Inlet Flow Rate (mL/hr)" yLabel="Plasma Recovery"/>
       <PerformanceChart data={data} xKey="flow_rate" yKey="pressure_drop_kPa" title="Pressure Drop vs. Flow Rate" xLabel="Inlet Flow Rate (mL/hr)" yLabel="Pressure Drop (kPa)" />
    </div>
  );
};
