import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'PortPulse Radar', description: 'Live container ship delay and port congestion radar' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
