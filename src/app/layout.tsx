import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Torre de Controle · GoGroup',
  description: 'Priorização operacional de pedidos com exceção',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
