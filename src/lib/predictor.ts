import { getLaps, getSessionDrivers, Lap, Driver } from './api';

export interface PredictionResult {
    driver: Driver;
    score: number;
    winProbability: number;
    insights: string[];
    stats: {
        qualiPos?: number;
        fpPace?: number;
        consistency?: number;
    };
}

interface DriverStats {
    qualiPos?: number;
    fpPace?: number;
    consistency?: number;
}

export async function predictRaceOutcome(qualiSessionKey?: number, practiceSessionKeys?: number[]): Promise<PredictionResult[]> {
    if (!qualiSessionKey && (!practiceSessionKeys || practiceSessionKeys.length === 0)) {
        return [];
    }

    // 1. Fetch Drivers (Use Quali list if available, else FP)
    const sessionForDrivers = qualiSessionKey || (practiceSessionKeys ? practiceSessionKeys[0] : 0);
    const drivers = await getSessionDrivers(sessionForDrivers);
    const driverMap = new Map<number, Driver>();
    drivers.forEach(d => driverMap.set(d.driver_number, d));

    const driverScores = new Map<number, number>();
    const driverInsights = new Map<number, string[]>();
    const driverStats = new Map<number, DriverStats>();

    // 2. Analyze Qualifying (Heaviest Weight)
    if (qualiSessionKey) {
        const laps = await getLaps(qualiSessionKey);
        // Find fastest lap for each driver
        const bestLaps = new Map<number, number>();
        laps.forEach(lap => {
            if (!lap.lap_duration) return;
            const currentBest = bestLaps.get(lap.driver_number) || Infinity;
            if (lap.lap_duration < currentBest) {
                bestLaps.set(lap.driver_number, lap.lap_duration);
            }
        });

        // Sort by time
        const sortedQuali = Array.from(bestLaps.entries()).sort((a, b) => a[1] - b[1]);

        sortedQuali.forEach((entry, index) => {
            const [driverNum] = entry;
            // Exponential decay points for qualifying: 1st=100, 2nd=~90, etc.
            const points = 100 * Math.pow(0.9, index);
            driverScores.set(driverNum, (driverScores.get(driverNum) || 0) + points);

            const stats = driverStats.get(driverNum) || {};
            stats.qualiPos = index + 1;
            driverStats.set(driverNum, stats);

            if (index === 0) {
                const insights = driverInsights.get(driverNum) || [];
                insights.push('Pole Position');
                driverInsights.set(driverNum, insights);
            }
        });
    }

    // 3. Analyze Practice (Long Run Pace & Consistency)
    if (practiceSessionKeys && practiceSessionKeys.length > 0) {
        for (const sessionKey of practiceSessionKeys) {
            const laps = await getLaps(sessionKey);

            // Group laps by driver
            const driverLaps = new Map<number, number[]>();
            laps.forEach(lap => {
                if (lap.lap_duration && !lap.is_pit_out_lap) {
                    const times = driverLaps.get(lap.driver_number) || [];
                    times.push(lap.lap_duration);
                    driverLaps.set(lap.driver_number, times);
                }
            });

            driverLaps.forEach((times, driverNum) => {
                if (times.length < 5) return; // Ignore short runs

                // Calculate average pace (excluding outliers/slow laps if any - simplified here)
                // Sort times and take median to be safe against cool-down laps
                times.sort((a, b) => a - b);
                const validTimes = times.slice(0, Math.min(times.length, 15)); // Take fastest 15 laps (assumes race sims)
                const sum = validTimes.reduce((a, b) => a + b, 0);
                const avg = sum / validTimes.length;

                // Score based on pace relative to others? 
                // This is hard without a baseline, so we'll look at consistency (Std Dev)
                const variance = validTimes.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / validTimes.length;
                const stdDev = Math.sqrt(variance);

                // Reward consistency (lower std dev)
                const consistencyScore = Math.max(0, 20 - (stdDev * 10)); // Arbitrary scaling
                driverScores.set(driverNum, (driverScores.get(driverNum) || 0) + consistencyScore);

                const stats = driverStats.get(driverNum) || {};
                stats.fpPace = avg;
                stats.consistency = stdDev;
                driverStats.set(driverNum, stats);
            });
        }
    }

    // 4. Normalize Probabilities
    const totalScore = Array.from(driverScores.values()).reduce((a, b) => a + b, 0);
    const results: PredictionResult[] = [];

    driverScores.forEach((score, driverNum) => {
        const driver = driverMap.get(driverNum);
        if (!driver) return;

        results.push({
            driver,
            score,
            winProbability: totalScore > 0 ? (score / totalScore) * 100 : 0,
            insights: driverInsights.get(driverNum) || [],
            stats: driverStats.get(driverNum) || {}
        });
    });

    return results.sort((a, b) => b.winProbability - a.winProbability);
}
