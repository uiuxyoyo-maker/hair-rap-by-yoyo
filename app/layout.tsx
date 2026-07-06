import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/lib/theme-context';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/lib/auth-context';
import { ShieldAlert } from 'lucide-react';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Hair Rap by Yoyo | Break Management System',
  description: 'Sophisticated full-stack break and attendance management system for Hair Rap by Yoyo.',
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="antialiased">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              
              {/* LOCKOUT COVER FOR SCREENS BELOW 1024px */}
              <div className="lg:hidden fixed inset-0 z-50 bg-slate-950 text-white flex flex-col items-center justify-center p-8 text-center select-none">
                <div className="space-y-6 max-w-xs">
                  <div className="space-y-1">
                    <h1 className="logo-font text-3xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 italic">
                      Hair Rap
                    </h1>
                    <p className="text-[10px] font-sans font-bold uppercase tracking-widest text-slate-500">
                      by Yoyo
                    </p>
                  </div>
                  
                  <div className="flex justify-center">
                    <div className="p-4 rounded-full bg-slate-900 border border-slate-800 text-amber-500 animate-pulse">
                      <ShieldAlert className="w-8 h-8" />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-base font-bold text-slate-200">
                      Desktop Browser Required
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      Please use a desktop browser for the best experience. The Break Management System is optimized for screens 1024px and above (1280px+ recommended).
                    </p>
                  </div>
                </div>
              </div>

              {/* DESKTOP CONTENT VIEW */}
              <div className="hidden lg:block min-h-screen bg-background text-foreground">
                {children}
              </div>

            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
