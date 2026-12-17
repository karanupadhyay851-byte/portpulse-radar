'use client';
import dynamic from 'next/dynamic';
// MapLibre needs the browser, so the whole radar loads client-side only.
const RadarApp = dynamic(() => import('@/components/RadarApp'), { ssr: false });
export default function Page() { return <RadarApp />; }
