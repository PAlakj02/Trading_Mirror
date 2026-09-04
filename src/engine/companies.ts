import type { Company } from './types';

// A pool of real, teen-recognizable companies. Real name/ticker/sector; the
// tier is a rough real-world volatility reputation used only to scale the
// synthetic price engine, no real price data is ever used or replayed.
export const COMPANY_POOL: Company[] = [
  { id: 'aapl', name: 'Apple', ticker: 'AAPL', sector: 'Tech', tier: 2, color: '#333333' },
  { id: 'msft', name: 'Microsoft', ticker: 'MSFT', sector: 'Tech', tier: 2, color: '#0078D4' },
  { id: 'googl', name: 'Google (Alphabet)', ticker: 'GOOGL', sector: 'Tech', tier: 2, color: '#4285F4' },
  { id: 'meta', name: 'Meta', ticker: 'META', sector: 'Tech', tier: 3, color: '#0866FF' },

  { id: 'amzn', name: 'Amazon', ticker: 'AMZN', sector: 'Retail', tier: 3, color: '#FF9900' },
  { id: 'wmt', name: 'Walmart', ticker: 'WMT', sector: 'Retail', tier: 1, color: '#0071CE' },
  { id: 'tgt', name: 'Target', ticker: 'TGT', sector: 'Retail', tier: 2, color: '#CC0000' },
  { id: 'etsy', name: 'Etsy', ticker: 'ETSY', sector: 'Retail', tier: 4, color: '#F1641E' },

  { id: 'ko', name: 'Coca-Cola', ticker: 'KO', sector: 'Food & Bev', tier: 1, color: '#F40009' },
  { id: 'mcd', name: "McDonald's", ticker: 'MCD', sector: 'Food & Bev', tier: 1, color: '#FFC72C' },
  { id: 'sbux', name: 'Starbucks', ticker: 'SBUX', sector: 'Food & Bev', tier: 2, color: '#00704A' },
  { id: 'cmg', name: 'Chipotle', ticker: 'CMG', sector: 'Food & Bev', tier: 3, color: '#A81612' },

  { id: 'tsla', name: 'Tesla', ticker: 'TSLA', sector: 'Auto', tier: 5, color: '#CC0000' },
  { id: 'f', name: 'Ford', ticker: 'F', sector: 'Auto', tier: 2, color: '#00095B' },
  { id: 'rivn', name: 'Rivian', ticker: 'RIVN', sector: 'Auto', tier: 5, color: '#0B2E33' },
  { id: 'tm', name: 'Toyota', ticker: 'TM', sector: 'Auto', tier: 1, color: '#EB0A1E' },

  { id: 'dis', name: 'Disney', ticker: 'DIS', sector: 'Entertainment', tier: 3, color: '#113CCF' },
  { id: 'nflx', name: 'Netflix', ticker: 'NFLX', sector: 'Entertainment', tier: 4, color: '#E50914' },
  { id: 'para', name: 'Paramount', ticker: 'PARA', sector: 'Entertainment', tier: 3, color: '#0064FF' },
  { id: 'hulu', name: 'Hulu', ticker: 'HULU', sector: 'Entertainment', tier: 4, color: '#1CE783' },

  { id: 'v', name: 'Visa', ticker: 'V', sector: 'Finance', tier: 2, color: '#1A1F71' },
  { id: 'pypl', name: 'PayPal', ticker: 'PYPL', sector: 'Finance', tier: 3, color: '#003087' },
  { id: 'coin', name: 'Coinbase', ticker: 'COIN', sector: 'Finance', tier: 5, color: '#0052FF' },
  { id: 'hood', name: 'Robinhood', ticker: 'HOOD', sector: 'Finance', tier: 5, color: '#00C805' },
];

export const BETA_BY_TIER: Record<Company['tier'], { beta: number; sigma: number }> = {
  1: { beta: 0.3, sigma: 0.008 },
  2: { beta: 0.6, sigma: 0.014 },
  3: { beta: 0.9, sigma: 0.022 },
  4: { beta: 1.3, sigma: 0.032 },
  5: { beta: 1.8, sigma: 0.045 },
};
