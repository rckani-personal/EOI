import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Expressions of India — Culture, seen closer', description: 'A living archive of the art, people and traditions shaping India.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
