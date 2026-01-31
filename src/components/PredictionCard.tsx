'use client';

import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { PredictionResult } from '@/lib/predictor';

interface PredictionCardProps {
    prediction: PredictionResult;
    index: number;
}

export function PredictionCard({ prediction, index }: PredictionCardProps) {
    const { driver, winProbability, insights, stats } = prediction;
    const isWinner = index === 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`relative overflow-hidden rounded-2xl p-6 ${isWinner
                ? 'bg-gradient-to-br from-yellow-500/20 to-orange-600/20 border-2 border-yellow-500/50'
                : 'bg-white/5 border border-white/10'
                }`}
        >
            {isWinner && (
                <div className="absolute top-0 right-0 p-3 bg-yellow-500 rounded-bl-xl">
                    <Trophy className="w-5 h-5 text-black" />
                </div>
            )}

            <div className="flex items-center gap-4 mb-4">
                <img
                    src={driver.headshot_url}
                    alt={driver.full_name}
                    className="w-16 h-16 rounded-full object-cover bg-neutral-800"
                    onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/64')}
                />
                <div>
                    <h3 className="text-xl font-bold">{driver.full_name}</h3>
                    <p className="text-sm text-neutral-400">{driver.team_name}</p>
                </div>
                <div className="ml-auto text-right">
                    <span className="text-3xl font-black">{winProbability.toFixed(1)}%</span>
                    <p className="text-xs text-neutral-500 uppercase tracking-wider">Win Prob</p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-black/20 p-2 rounded text-center">
                    <span className="block text-xs text-neutral-500">Quali</span>
                    <span className="font-mono">{stats.qualiPos ? `P${stats.qualiPos}` : '-'}</span>
                </div>
                <div className="bg-black/20 p-2 rounded text-center">
                    <span className="block text-xs text-neutral-500">FP Pace</span>
                    <span className="font-mono">{stats.fpPace ? `${stats.fpPace.toFixed(3)}s` : '-'}</span>
                </div>
                <div className="bg-black/20 p-2 rounded text-center">
                    <span className="block text-xs text-neutral-500">Consistency</span>
                    <span className="font-mono">{stats.consistency ? stats.consistency.toFixed(3) : '-'}</span>
                </div>
            </div>

            {insights.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {insights.map((insight, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded-full border border-blue-500/20">
                            {insight}
                        </span>
                    ))}
                </div>
            )}
        </motion.div>
    );
}
