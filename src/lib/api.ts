import axios from 'axios';

const BASE_URL = 'https://api.openf1.org/v1';
const ERGAST_BASE = 'https://api.jolpi.ca/ergast/f1';

export interface Session {
    session_key: number;
    session_name: string;
    date_start: string;
    date_end: string;
    year: number;
    country_name: string;
    circuit_short_name: string;
    meeting_key: number;
}

export interface Driver {
    driver_number: number;
    full_name: string;
    team_name: string;
    headshot_url: string;
    country_code: string;
    name_acronym: string;
    session_key: number;
    meeting_key: number;
}

export interface Lap {
    lap_number: number;
    lap_duration: number;
    driver_number: number;
    date_start: string;
    is_pit_out_lap: boolean;
    session_key: number;
}

export interface Position {
    driver_number: number;
    position: number;
    date: string;
    session_key: number;
}

// Ergast API Types
export interface ErgastDriver {
    driverId: string;
    permanentNumber?: string;
    code?: string;
    givenName: string;
    familyName: string;
    nationality: string;
}

export interface ErgastConstructor {
    constructorId: string;
    name: string;
    nationality: string;
}

export interface ErgastStanding {
    position: string;
    points: string;
    wins: string;
    Driver: ErgastDriver;
    Constructors: ErgastConstructor[];
}

// Cache
const cache: Record<string, { timestamp: number; data: any }> = {};
const CACHE_DURATION = 1000 * 60 * 5; // 5 minutes

async function fetchData<T>(endpoint: string, params: Record<string, string | number> = {}): Promise<T[]> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => query.append(key, String(value)));

    const url = `${BASE_URL}${endpoint}?${query.toString()}`;

    if (cache[url] && Date.now() - cache[url].timestamp < CACHE_DURATION) {
        return cache[url].data as T[];
    }

    try {
        const response = await axios.get(url);
        cache[url] = { timestamp: Date.now(), data: response.data };
        return response.data as T[];
    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        return [];
    }
}

async function fetchErgast<T>(endpoint: string): Promise<T | null> {
    const url = `${ERGAST_BASE}${endpoint}.json`;

    if (cache[url] && Date.now() - cache[url].timestamp < CACHE_DURATION) {
        return cache[url].data as T;
    }

    try {
        const response = await axios.get(url);
        cache[url] = { timestamp: Date.now(), data: response.data };
        return response.data as T;
    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        return null;
    }
}

export async function getSessions(year: number, country_name?: string) {
    const params: Record<string, string | number> = { year };
    if (country_name) params.country_name = country_name;
    return fetchData<Session>('/sessions', params);
}

export async function getSessionDrivers(session_key: number) {
    return fetchData<Driver>('/drivers', { session_key });
}

export async function getLaps(session_key: number, driver_number?: number) {
    const params: Record<string, string | number> = { session_key };
    if (driver_number) params.driver_number = driver_number;
    return fetchData<Lap>('/laps', params);
}

export async function getPositions(session_key: number, driver_number?: number) {
    const params: Record<string, string | number> = { session_key };
    if (driver_number) params.driver_number = driver_number;
    return fetchData<Position>('/position', params);
}

// Ergast API Functions
export async function getDriverStandings(year: number): Promise<ErgastStanding[]> {
    const data = await fetchErgast<any>(`/${year}/driverStandings`);
    if (!data?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings) {
        return [];
    }
    return data.MRData.StandingsTable.StandingsLists[0].DriverStandings;
}

export async function getConstructorStandings(year: number): Promise<any[]> {
    const data = await fetchErgast<any>(`/${year}/constructorStandings`);
    if (!data?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings) {
        return [];
    }
    return data.MRData.StandingsTable.StandingsLists[0].ConstructorStandings;
}

export async function getRaceSchedule(year: number): Promise<any[]> {
    const data = await fetchErgast<any>(`/${year}`);
    if (!data?.MRData?.RaceTable?.Races) {
        return [];
    }
    return data.MRData.RaceTable.Races;
}
