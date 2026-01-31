'use client';

import { useState, useEffect } from 'react';
import { Session, getSessions, getDriverStandings, ErgastStanding } from '@/lib/api';
import { predictRaceOutcome, PredictionResult } from '@/lib/predictor';
import { generatePDFReport } from '@/lib/pdfGenerator';
import { Trophy, TrendingUp, Gauge, Loader2, Calendar, MapPin, Flag, Award, Target, Activity, Download, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

export default function Dashboard() {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [selectedYear, setSelectedYear] = useState(2023);
    const [selectedMeeting, setSelectedMeeting] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [predictions, setPredictions] = useState<PredictionResult[]>([]);
    const [raceName, setRaceName] = useState('');
    const [circuitName, setCircuitName] = useState('');
    const [driverStandings, setDriverStandings] = useState<ErgastStanding[]>([]);

    useEffect(() => {
        async function loadSessions(year: number) {
            setLoading(true);
            const data = await getSessions(year);
            setSessions(data);
            setLoading(false);
        }
        loadSessions(selectedYear);
    }, [selectedYear]);

    const meetings = sessions.reduce((acc, session) => {
        if (!acc.find(m => m.meeting_key === session.meeting_key)) {
            acc.push(session);
        }
        return acc;
    }, [] as Session[]);

    async function handleRaceSelect(meetingKey: number, name: string, circuit: string) {
        setSelectedMeeting(meetingKey);
        setRaceName(name);
        setCircuitName(circuit);
        setLoading(true);
        setPredictions([]);

        const raceSessions = sessions.filter(s => s.meeting_key === meetingKey);

        const quali = raceSessions.find(s => s.session_name === 'Qualifying');
        const fp1 = raceSessions.find(s => s.session_name === 'Practice 1');
        const fp2 = raceSessions.find(s => s.session_name === 'Practice 2');
        const fp3 = raceSessions.find(s => s.session_name === 'Practice 3');

        const practiceKeys = [fp1, fp2, fp3].filter(Boolean).map(s => s!.session_key);

        try {
            const results = await predictRaceOutcome(quali?.session_key, practiceKeys);
            setPredictions(results);
        } catch (e) {
            console.error("Prediction failed:", e);
        } finally {
            setLoading(false);
        }
    }

    const topThree = predictions.slice(0, 3);
    const restOfField = predictions.slice(3, 15);

    return (
        <div className="min-h-screen bg-neutral-950 text-white">
            {/* Header */}
            <header className="bg-gradient-to-r from-red-600 to-orange-600 shadow-2xl">
                <div className="max-w-[1600px] mx-auto px-8 py-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                                <Flag className="w-7 h-7 text-red-600" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-black tracking-tight">RACEDAY PREDICT</h1>
                                <p className="text-red-100 text-sm">Formula 1 Race Winner Prediction System</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-red-100 font-medium">Season:</span>
                            {[2023, 2024].map(year => (
                                <button
                                    key={year}
                                    onClick={() => setSelectedYear(year)}
                                    className={clsx(
                                        "px-6 py-2.5 rounded-lg font-bold text-sm transition-all",
                                        selectedYear === year
                                            ? "bg-white text-red-600 shadow-lg"
                                            : "bg-white/20 text-white hover:bg-white/30"
                                    )}
                                >
                                    {year}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            <div className="max-w-[1600px] mx-auto px-8 py-8">
                <div className="grid grid-cols-12 gap-8">
                    {/* Sidebar - Race Selection */}
                    <aside className="col-span-3">
                        <div className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden sticky top-8">
                            <div className="bg-gradient-to-r from-neutral-800 to-neutral-900 px-6 py-4 border-b border-neutral-700">
                                <h2 className="font-bold text-lg flex items-center gap-2">
                                    <Calendar className="w-5 h-5 text-red-500" />
                                    Grand Prix Calendar
                                </h2>
                                <p className="text-xs text-neutral-400 mt-1">{meetings.length} races available</p>
                            </div>

                            <div className="max-h-[calc(100vh-250px)] overflow-y-auto p-4 space-y-2">
                                {loading && meetings.length === 0 && (
                                    <div className="flex items-center justify-center gap-2 text-neutral-500 py-8">
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        <span className="text-sm">Loading races...</span>
                                    </div>
                                )}

                                {meetings.map((meeting, index) => (
                                    <button
                                        key={meeting.meeting_key}
                                        onClick={() => handleRaceSelect(meeting.meeting_key, meeting.country_name, meeting.circuit_short_name)}
                                        className={clsx(
                                            "w-full text-left p-4 rounded-lg border transition-all group",
                                            selectedMeeting === meeting.meeting_key
                                                ? "bg-red-600 border-red-500 shadow-lg"
                                                : "bg-neutral-800/50 border-neutral-700 hover:border-red-500/50 hover:bg-neutral-800"
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={clsx(
                                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                                                selectedMeeting === meeting.meeting_key ? "bg-white text-red-600" : "bg-neutral-700 text-neutral-400"
                                            )}>
                                                {index + 1}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-sm truncate">{meeting.country_name}</div>
                                                <div className={clsx(
                                                    "text-xs truncate",
                                                    selectedMeeting === meeting.meeting_key ? "text-red-100" : "text-neutral-500"
                                                )}>
                                                    {meeting.circuit_short_name}
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="col-span-9">
                        {!selectedMeeting ? (
                            <div className="h-[600px] flex flex-col items-center justify-center bg-neutral-900 rounded-xl border-2 border-dashed border-neutral-800">
                                <Trophy className="w-20 h-20 text-neutral-700 mb-4" />
                                <h3 className="text-2xl font-bold text-neutral-400 mb-2">Select a Grand Prix</h3>
                                <p className="text-neutral-600">Choose a race from the calendar to view AI predictions</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* Race Header */}
                                <div className="bg-gradient-to-r from-neutral-900 to-neutral-800 rounded-xl border border-neutral-700 p-6">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <MapPin className="w-6 h-6 text-red-500" />
                                                <h2 className="text-3xl font-black">{raceName} Grand Prix</h2>
                                            </div>
                                            <p className="text-neutral-400 flex items-center gap-2">
                                                <Flag className="w-4 h-4" />
                                                {circuitName} • {selectedYear}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {predictions.length > 0 && !loading && (
                                                <button
                                                    onClick={() => generatePDFReport(raceName, circuitName, selectedYear, predictions)}
                                                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 px-4 py-2.5 rounded-lg font-bold text-sm transition-all shadow-lg hover:shadow-xl"
                                                >
                                                    <Download className="w-4 h-4" />
                                                    Download PDF Report
                                                </button>
                                            )}
                                            {loading && (
                                                <div className="flex items-center gap-2 bg-red-600/20 px-4 py-2 rounded-lg border border-red-500/30">
                                                    <Loader2 className="w-5 h-5 animate-spin text-red-500" />
                                                    <span className="text-sm font-medium">Analyzing data...</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <AnimatePresence mode="wait">
                                    {!loading && predictions.length > 0 ? (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="space-y-6"
                                        >
                                            {/* Podium Predictions */}
                                            <div>
                                                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                                    <Award className="w-5 h-5 text-yellow-500" />
                                                    Podium Predictions
                                                </h3>
                                                <div className="grid grid-cols-3 gap-4">
                                                    {topThree.map((p, i) => (
                                                        <motion.div
                                                            key={p.driver.driver_number}
                                                            initial={{ opacity: 0, y: 20 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ delay: i * 0.1 }}
                                                            className={clsx(
                                                                "relative rounded-xl p-6 border-2",
                                                                i === 0 && "bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500",
                                                                i === 1 && "bg-gradient-to-br from-neutral-400/20 to-neutral-500/20 border-neutral-400",
                                                                i === 2 && "bg-gradient-to-br from-orange-700/20 to-orange-800/20 border-orange-700"
                                                            )}
                                                        >
                                                            <div className="absolute top-4 right-4">
                                                                <div className={clsx(
                                                                    "w-10 h-10 rounded-full flex items-center justify-center font-black text-lg",
                                                                    i === 0 && "bg-yellow-500 text-black",
                                                                    i === 1 && "bg-neutral-400 text-black",
                                                                    i === 2 && "bg-orange-700 text-white"
                                                                )}>
                                                                    {i + 1}
                                                                </div>
                                                            </div>

                                                            <img
                                                                src={p.driver.headshot_url || 'https://via.placeholder.com/120'}
                                                                alt={p.driver.full_name}
                                                                className="w-24 h-24 rounded-full object-cover border-4 border-white/20 mb-4 mx-auto"
                                                                onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/120')}
                                                            />

                                                            <h4 className="font-bold text-lg text-center mb-1">{p.driver.full_name}</h4>
                                                            <p className="text-xs text-neutral-400 text-center mb-4">{p.driver.team_name}</p>

                                                            <div className="bg-black/30 rounded-lg p-3 text-center mb-3">
                                                                <div className="text-3xl font-black mb-1">{p.winProbability.toFixed(1)}%</div>
                                                                <div className="text-xs text-neutral-400 uppercase tracking-wider">Win Probability</div>
                                                            </div>

                                                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                                                <div>
                                                                    <div className="text-neutral-500 mb-1">Quali</div>
                                                                    <div className="font-bold">{p.stats.qualiPos ? `P${p.stats.qualiPos}` : '-'}</div>
                                                                </div>
                                                                <div>
                                                                    <div className="text-neutral-500 mb-1">Pace</div>
                                                                    <div className="font-bold text-xs">{p.stats.fpPace ? `${p.stats.fpPace.toFixed(2)}s` : '-'}</div>
                                                                </div>
                                                                <div>
                                                                    <div className="text-neutral-500 mb-1">Const.</div>
                                                                    <div className="font-bold text-xs">{p.stats.consistency ? p.stats.consistency.toFixed(3) : '-'}</div>
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Rest of Field */}
                                            {restOfField.length > 0 && (
                                                <div>
                                                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                                        <Target className="w-5 h-5 text-blue-500" />
                                                        Full Field Analysis
                                                    </h3>
                                                    <div className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden">
                                                        <table className="w-full">
                                                            <thead className="bg-neutral-800 border-b border-neutral-700">
                                                                <tr className="text-left text-xs font-bold text-neutral-400 uppercase tracking-wider">
                                                                    <th className="px-6 py-4 w-16">Pos</th>
                                                                    <th className="px-6 py-4">Driver</th>
                                                                    <th className="px-6 py-4">Team</th>
                                                                    <th className="px-6 py-4 text-center">Win %</th>
                                                                    <th className="px-6 py-4 text-center">Quali</th>
                                                                    <th className="px-6 py-4 text-center">FP Pace</th>
                                                                    <th className="px-6 py-4 text-center">Consistency</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-neutral-800">
                                                                {restOfField.map((p, i) => (
                                                                    <motion.tr
                                                                        key={p.driver.driver_number}
                                                                        initial={{ opacity: 0 }}
                                                                        animate={{ opacity: 1 }}
                                                                        transition={{ delay: i * 0.03 }}
                                                                        className="hover:bg-neutral-800/50 transition-colors"
                                                                    >
                                                                        <td className="px-6 py-4">
                                                                            <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center font-bold text-sm">
                                                                                {i + 4}
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-6 py-4">
                                                                            <div className="flex items-center gap-3">
                                                                                <img
                                                                                    src={p.driver.headshot_url || 'https://via.placeholder.com/40'}
                                                                                    alt={p.driver.full_name}
                                                                                    className="w-10 h-10 rounded-full object-cover border-2 border-neutral-700"
                                                                                    onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/40')}
                                                                                />
                                                                                <span className="font-bold">{p.driver.full_name}</span>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-6 py-4 text-neutral-400 text-sm">{p.driver.team_name}</td>
                                                                        <td className="px-6 py-4 text-center">
                                                                            <div className="inline-flex items-center gap-2 bg-red-600/20 px-3 py-1 rounded-full border border-red-500/30">
                                                                                <Activity className="w-3 h-3 text-red-500" />
                                                                                <span className="font-bold text-sm">{p.winProbability.toFixed(1)}%</span>
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-6 py-4 text-center font-mono text-sm">
                                                                            {p.stats.qualiPos ? `P${p.stats.qualiPos}` : '-'}
                                                                        </td>
                                                                        <td className="px-6 py-4 text-center font-mono text-sm text-neutral-400">
                                                                            {p.stats.fpPace ? `${p.stats.fpPace.toFixed(3)}s` : '-'}
                                                                        </td>
                                                                        <td className="px-6 py-4 text-center font-mono text-sm text-neutral-400">
                                                                            {p.stats.consistency ? p.stats.consistency.toFixed(3) : '-'}
                                                                        </td>
                                                                    </motion.tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}
                                        </motion.div>
                                    ) : !loading && (
                                        <div className="bg-neutral-900 rounded-xl border border-neutral-800 p-12 text-center">
                                            <Activity className="w-16 h-16 text-neutral-700 mx-auto mb-4" />
                                            <h3 className="text-xl font-bold text-neutral-400 mb-2">No Prediction Data Available</h3>
                                            <p className="text-neutral-600">Session data for this race is not yet available or incomplete.</p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}
