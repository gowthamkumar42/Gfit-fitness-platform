import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Providers from './providers';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', fallback: ['system-ui', 'sans-serif'] });

export const metadata: Metadata = {
  title: 'GFit — Your Personal Fitness Coach',
  description: 'AI-powered fitness platform with personalized workout plans, progress tracking, and expert guidance.',
  keywords: 'fitness, workout, gym, personal trainer, AI fitness coach, workout plans',
  openGraph: {
    title: 'GFit — Your Personal Fitness Coach',
    description: 'Transform your fitness journey with AI-powered workout plans and progress tracking.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-inter antialiased bg-[#0b0813] text-white`} style={{ background: '#0b0813', color: '#ffffff' }}>
        <Providers>
          <AuthProvider>
            {children}
            <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#140e24',
                color: '#ffffff',
                border: '1.5px solid #271c40',
                boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              },
              success: { iconTheme: { primary: '#f59e0b', secondary: '#140e24' } },
              error: { iconTheme: { primary: '#fb7185', secondary: '#140e24' } },
            }}
          />
        </AuthProvider>
      </Providers>
      </body>
    </html>
  );
}
