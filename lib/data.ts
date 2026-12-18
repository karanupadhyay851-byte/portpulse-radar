export interface PortDef {
  id: string;
  name: string;
  country: string;
  region: 'India' | 'Arabia' | 'Asia' | 'Europe' | 'USA' | 'Africa' | 'Oceania';
  lat: number;
  lng: number;
  baseWaitHrs: number;
}

export const FLAGS = ['Panama', 'Liberia', 'Marshall Islands', 'Singapore', 'Hong Kong', 'Malta', 'Bahamas', 'Denmark'];
export const CARRIERS = ['Maersk', 'MSC', 'CMA CGM', 'COSCO', 'Hapag-Lloyd', 'ONE', 'Evergreen', 'Yang Ming'];
export const NAMES = [
  'MSC Irina', 'Ever Ace', 'Madrid Maersk', 'CMA CGM Jacques Saade', 'COSCO Shipping Universe',
  'HMM Algeciras', 'ONE Apus', 'Hapag-Lloyd Berlin Express', 'MSC Tessa', 'Ever Alot',
  'Maersk Mc-Kinney Moller', 'CMA CGM Marco Polo', 'OOCL Hong Kong', 'YM Wish', 'MOL Triumph',
  'MSC Gulsun', 'Ever Given', 'Munich Maersk', 'COSCO Taurus', 'ONE Commitment',
];

export const PORTS: PortDef[] = [
  { id: 'mundra', name: 'Mundra', country: 'India', region: 'India', lat: 22.74, lng: 69.7, baseWaitHrs: 38 },
  { id: 'jnpt', name: 'Nhava Sheva (JNPT)', country: 'India', region: 'India', lat: 18.95, lng: 72.95, baseWaitHrs: 26 },
  { id: 'kandla', name: 'Kandla', country: 'India', region: 'India', lat: 23.0, lng: 70.22, baseWaitHrs: 24 },
  { id: 'pipavav', name: 'Pipavav', country: 'India', region: 'India', lat: 20.91, lng: 71.51, baseWaitHrs: 18 },
  { id: 'hazira', name: 'Hazira', country: 'India', region: 'India', lat: 21.08, lng: 72.62, baseWaitHrs: 20 },
  { id: 'cochin', name: 'Cochin', country: 'India', region: 'India', lat: 9.97, lng: 76.24, baseWaitHrs: 16 },
  { id: 'chennai', name: 'Chennai', country: 'India', region: 'India', lat: 13.1, lng: 80.3, baseWaitHrs: 28 },
  { id: 'vizag', name: 'Visakhapatnam', country: 'India', region: 'India', lat: 17.69, lng: 83.29, baseWaitHrs: 21 },
  { id: 'kolkata', name: 'Kolkata', country: 'India', region: 'India', lat: 22.03, lng: 88.08, baseWaitHrs: 32 },
  { id: 'jebel-ali', name: 'Jebel Ali', country: 'UAE', region: 'Arabia', lat: 25.01, lng: 55.06, baseWaitHrs: 17 },
  { id: 'khalifa', name: 'Khalifa Port', country: 'UAE', region: 'Arabia', lat: 24.81, lng: 54.64, baseWaitHrs: 14 },
  { id: 'jeddah', name: 'Jeddah', country: 'Saudi Arabia', region: 'Arabia', lat: 21.48, lng: 39.15, baseWaitHrs: 25 },
  { id: 'dammam', name: 'Dammam', country: 'Saudi Arabia', region: 'Arabia', lat: 26.52, lng: 50.19, baseWaitHrs: 19 },
  { id: 'salalah', name: 'Salalah', country: 'Oman', region: 'Arabia', lat: 16.94, lng: 54.0, baseWaitHrs: 15 },
  { id: 'sohar', name: 'Sohar', country: 'Oman', region: 'Arabia', lat: 24.49, lng: 56.63, baseWaitHrs: 14 },
  { id: 'hamad', name: 'Hamad Port', country: 'Qatar', region: 'Arabia', lat: 25.03, lng: 51.63, baseWaitHrs: 16 },
  { id: 'shuwaikh', name: 'Kuwait Port', country: 'Kuwait', region: 'Arabia', lat: 29.36, lng: 47.93, baseWaitHrs: 22 },
  { id: 'port-said', name: 'Port Said & Suez', country: 'Egypt', region: 'Arabia', lat: 31.25, lng: 32.31, baseWaitHrs: 29 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', region: 'Asia', lat: 1.26, lng: 103.82, baseWaitHrs: 24 },
  { id: 'port-klang', name: 'Port Klang', country: 'Malaysia', region: 'Asia', lat: 3.0, lng: 101.36, baseWaitHrs: 22 },
  { id: 'colombo', name: 'Colombo', country: 'Sri Lanka', region: 'Asia', lat: 6.95, lng: 79.84, baseWaitHrs: 20 },
  { id: 'shanghai', name: 'Shanghai', country: 'China', region: 'Asia', lat: 30.63, lng: 122.06, baseWaitHrs: 31 },
  { id: 'ningbo', name: 'Ningbo', country: 'China', region: 'Asia', lat: 29.93, lng: 121.88, baseWaitHrs: 27 },
  { id: 'shenzhen', name: 'Shenzhen & HK', country: 'China', region: 'Asia', lat: 22.33, lng: 114.12, baseWaitHrs: 23 },
  { id: 'busan', name: 'Busan', country: 'South Korea', region: 'Asia', lat: 35.1, lng: 129.04, baseWaitHrs: 19 },
  { id: 'tokyo', name: 'Tokyo & Yokohama', country: 'Japan', region: 'Asia', lat: 35.45, lng: 139.68, baseWaitHrs: 15 },
  { id: 'kaohsiung', name: 'Kaohsiung', country: 'Taiwan', region: 'Asia', lat: 22.56, lng: 120.3, baseWaitHrs: 17 },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonesia', region: 'Asia', lat: -6.1, lng: 106.88, baseWaitHrs: 26 },
  { id: 'rotterdam', name: 'Rotterdam', country: 'Netherlands', region: 'Europe', lat: 51.95, lng: 4.14, baseWaitHrs: 16 },
  { id: 'antwerp', name: 'Antwerp', country: 'Belgium', region: 'Europe', lat: 51.31, lng: 4.32, baseWaitHrs: 18 },
  { id: 'hamburg', name: 'Hamburg', country: 'Germany', region: 'Europe', lat: 53.52, lng: 9.93, baseWaitHrs: 21 },
  { id: 'felixstowe', name: 'Felixstowe', country: 'UK', region: 'Europe', lat: 51.95, lng: 1.31, baseWaitHrs: 19 },
  { id: 'algeciras', name: 'Algeciras', country: 'Spain', region: 'Europe', lat: 36.13, lng: -5.43, baseWaitHrs: 15 },
  { id: 'piraeus', name: 'Piraeus', country: 'Greece', region: 'Europe', lat: 37.94, lng: 23.62, baseWaitHrs: 17 },
  { id: 'la-lb', name: 'LA & Long Beach', country: 'USA', region: 'USA', lat: 33.74, lng: -118.26, baseWaitHrs: 29 },
  { id: 'ny-nj', name: 'New York & NJ', country: 'USA', region: 'USA', lat: 40.66, lng: -74.14, baseWaitHrs: 22 },
  { id: 'savannah', name: 'Savannah', country: 'USA', region: 'USA', lat: 32.08, lng: -81.09, baseWaitHrs: 24 },
  { id: 'houston', name: 'Houston', country: 'USA', region: 'USA', lat: 29.73, lng: -95.27, baseWaitHrs: 20 },
  { id: 'seattle', name: 'Seattle & Tacoma', country: 'USA', region: 'USA', lat: 47.58, lng: -122.35, baseWaitHrs: 18 },
  { id: 'charleston', name: 'Charleston', country: 'USA', region: 'USA', lat: 32.79, lng: -79.92, baseWaitHrs: 19 },
  { id: 'tanger-med', name: 'Tanger Med', country: 'Morocco', region: 'Africa', lat: 35.89, lng: -5.5, baseWaitHrs: 16 },
  { id: 'durban', name: 'Durban', country: 'South Africa', region: 'Africa', lat: -29.87, lng: 31.03, baseWaitHrs: 34 },
  { id: 'cape-town', name: 'Cape Town', country: 'South Africa', region: 'Africa', lat: -33.9, lng: 18.43, baseWaitHrs: 28 },
  { id: 'mombasa', name: 'Mombasa', country: 'Kenya', region: 'Africa', lat: -4.06, lng: 39.66, baseWaitHrs: 25 },
  { id: 'dar-es-salaam', name: 'Dar es Salaam', country: 'Tanzania', region: 'Africa', lat: -6.83, lng: 39.29, baseWaitHrs: 27 },
  { id: 'lagos', name: 'Lagos (Apapa)', country: 'Nigeria', region: 'Africa', lat: 6.43, lng: 3.38, baseWaitHrs: 36 },
  { id: 'djibouti', name: 'Djibouti', country: 'Djibouti', region: 'Africa', lat: 11.6, lng: 43.1, baseWaitHrs: 19 },
  { id: 'melbourne', name: 'Melbourne', country: 'Australia', region: 'Oceania', lat: -37.84, lng: 144.91, baseWaitHrs: 17 },
  { id: 'sydney', name: 'Sydney', country: 'Australia', region: 'Oceania', lat: -33.97, lng: 151.22, baseWaitHrs: 19 },
  { id: 'brisbane', name: 'Brisbane', country: 'Australia', region: 'Oceania', lat: -27.38, lng: 153.17, baseWaitHrs: 15 },
  { id: 'fremantle', name: 'Fremantle', country: 'Australia', region: 'Oceania', lat: -32.04, lng: 115.74, baseWaitHrs: 14 },
  { id: 'auckland', name: 'Auckland', country: 'New Zealand', region: 'Oceania', lat: -36.84, lng: 174.78, baseWaitHrs: 16 },
  { id: 'tauranga', name: 'Tauranga', country: 'New Zealand', region: 'Oceania', lat: -37.65, lng: 176.18, baseWaitHrs: 15 },
];

export const CHOKEPOINTS = [
  { name: 'Strait of Hormuz', box: [24.5, 54.0, 27.0, 57.5] },
  { name: 'Strait of Malacca', box: [0.5, 98.5, 6.5, 104.5] },
  { name: 'Suez Canal', box: [29.5, 32.0, 31.6, 32.8] },
  { name: 'English Channel', box: [49.5, -4.5, 53.0, 4.8] },
  { name: 'Cape of Good Hope', box: [-35.5, 17.5, -33.5, 20.5] },
  { name: 'Tasman & Bass Strait', box: [-39.0, 144.0, -33.0, 176.5] },
];

export const ROUTES: { name: string; pts: [number, number][] }[] = [
  { name: 'India - Gulf - Suez', pts: [[69.7, 22.74], [62.0, 24.5], [55.06, 25.01], [56.5, 26.2], [43.5, 12.6], [32.31, 31.25]] },
  { name: 'Suez - Rotterdam', pts: [[32.31, 31.25], [15.0, 36.5], [-5.43, 36.13], [-9.5, 43.0], [1.31, 51.95], [4.14, 51.95]] },
  { name: 'Asia - Cape of Good Hope - Europe', pts: [[103.82, 1.26], [31.03, -29.87], [18.43, -33.9], [3.38, 6.43], [-5.5, 35.89], [4.14, 51.95]] },
  { name: 'India - Singapore - East Asia', pts: [[72.95, 18.95], [79.84, 6.95], [95.0, 5.8], [103.82, 1.26], [114.12, 22.33], [122.06, 30.63], [129.04, 35.1]] },
  { name: 'Singapore - Australia & NZ', pts: [[103.82, 1.26], [106.88, -6.1], [115.74, -32.04], [144.91, -37.84], [151.22, -33.97], [174.78, -36.84]] },
  { name: 'Trans-Pacific to USA', pts: [[122.06, 30.63], [139.68, 35.45], [-170.0, 42.0], [-122.35, 47.58], [-118.26, 33.74]] },
];
