import type { Sector } from './types';

// Copy-only "intel file" for each company, shown on the Play screen's company
// card. Pure flavor/education, never read by the price engine or scoring.

export interface CompanyInfo {
  /** One-line hook, what the company is known for. */
  tagline: string;
  /** What the company actually does, in plain teen-friendly language. */
  about: string;
  /** A quick memorable fact. */
  funFact: string;
}

export const COMPANY_INFO: Record<string, CompanyInfo> = {
  aapl: {
    tagline: 'iPhones, Macs & AirPods',
    about: 'Designs iPhones, Macs, iPads and AirPods, and earns more every year from services like the App Store, iCloud and Apple Music.',
    funFact: 'Apple sells over 200 million iPhones in a typical year.',
  },
  msft: {
    tagline: 'Windows, Xbox & the cloud',
    about: 'Makes Windows, Office and Xbox, but its biggest money-maker today is Azure, the cloud that runs other companies’ apps.',
    funFact: 'Microsoft owns Minecraft, LinkedIn and GitHub.',
  },
  googl: {
    tagline: 'Search, YouTube & Android',
    about: 'Runs Google Search, YouTube, Android and Maps. Most of its money comes from ads shown next to what you search and watch.',
    funFact: 'Google handles billions of searches every single day.',
  },
  meta: {
    tagline: 'Instagram, WhatsApp & Facebook',
    about: 'Owns Instagram, WhatsApp and Facebook, earning almost all its revenue from ads. Also betting big on VR and AI.',
    funFact: 'Over 3 billion people use at least one Meta app every day.',
  },
  amzn: {
    tagline: 'Online shopping & AWS',
    about: 'The world’s biggest online store, plus Prime Video and AWS, the cloud service behind a huge chunk of the internet.',
    funFact: 'AWS often earns more profit than all of Amazon’s shopping combined.',
  },
  wmt: {
    tagline: 'Everyday low prices',
    about: 'Runs thousands of supermarkets and superstores. People shop here in good times and bad, which makes it famously steady.',
    funFact: 'Walmart is the largest private employer in the world.',
  },
  tgt: {
    tagline: 'Big-box style & essentials',
    about: 'A big-box retailer mixing groceries and essentials with trendy home goods, clothes and exclusive brand collabs.',
    funFact: 'The red bullseye logo has been around since 1962.',
  },
  etsy: {
    tagline: 'Handmade & vintage marketplace',
    about: 'An online marketplace where small creators sell handmade, vintage and custom items. Etsy takes a cut of each sale.',
    funFact: 'Millions of independent sellers run shops on Etsy.',
  },
  ko: {
    tagline: 'The world’s favourite fizz',
    about: 'Sells Coca-Cola plus hundreds of other drinks like Sprite, Fanta and smartwater in nearly every country on Earth.',
    funFact: 'Around 2 billion Coca-Cola drinks are served every day.',
  },
  mcd: {
    tagline: 'Burgers, fries & real estate',
    about: 'Runs the world’s biggest burger chain. Most restaurants are franchised, so McDonald’s earns rent and fees from owners.',
    funFact: 'McDonald’s serves tens of millions of customers daily.',
  },
  sbux: {
    tagline: 'Coffee on every corner',
    about: 'The world’s largest coffee chain, with tens of thousands of stores and a massive rewards app that drives repeat visits.',
    funFact: 'Starbucks’ app works almost like a bank, holding customer balances.',
  },
  cmg: {
    tagline: 'Build-your-own burritos',
    about: 'A fast-casual Mexican grill known for fresh ingredients and fast lines. Investors watch how fast it opens new stores.',
    funFact: 'Chipotle opened its first restaurant in Denver in 1993.',
  },
  tsla: {
    tagline: 'EVs, batteries & hype',
    about: 'Makes electric cars and battery storage. Its stock is famous for huge swings driven by news, hype and its CEO.',
    funFact: 'Tesla is often worth more than many old carmakers combined.',
  },
  f: {
    tagline: 'Trucks since 1903',
    about: 'A classic American carmaker best known for the F-150 pickup, now pushing into electric versions like the Mustang Mach-E.',
    funFact: 'The F-Series has been America’s best-selling truck for decades.',
  },
  rivn: {
    tagline: 'Adventure EVs',
    about: 'A young electric-vehicle maker building adventure trucks, SUVs and delivery vans. Still spending heavily to grow.',
    funFact: 'Amazon ordered 100,000 Rivian electric delivery vans.',
  },
  tm: {
    tagline: 'Reliable rides worldwide',
    about: 'Japan’s giant carmaker behind Corolla, Camry and Prius. Known for reliability and a slow, steady approach.',
    funFact: 'Toyota often sells the most cars of any company on Earth.',
  },
  dis: {
    tagline: 'Parks, Marvel & Disney+',
    about: 'Owns theme parks, Disney+, Marvel, Pixar, Star Wars and ESPN. Earns from tickets, streaming, movies and merch.',
    funFact: 'Disney World is about the size of San Francisco.',
  },
  nflx: {
    tagline: 'Stream everything',
    about: 'The biggest streaming service, earning from monthly subscriptions. Its stock jumps or drops on subscriber numbers.',
    funFact: 'Netflix started out mailing DVDs in red envelopes.',
  },
  para: {
    tagline: 'Movies, CBS & Paramount+',
    about: 'A media company behind Paramount Pictures, CBS, MTV, Nickelodeon and Paramount+. Competing hard in streaming.',
    funFact: 'Paramount is one of the oldest film studios in Hollywood.',
  },
  hulu: {
    tagline: 'TV the day after it airs',
    about: 'A streaming service for next-day TV, originals and live TV. In real life it’s owned by Disney; here it trades solo.',
    funFact: 'Hulu was one of the first big US streaming services.',
  },
  v: {
    tagline: 'The card network',
    about: 'Runs the network that moves money when you tap a card. Visa earns a tiny fee on billions of transactions.',
    funFact: 'Visa doesn’t lend money, banks issue the cards.',
  },
  pypl: {
    tagline: 'Pay online & Venmo',
    about: 'Lets people pay online and send money to friends through PayPal and Venmo, earning a fee on each payment.',
    funFact: 'PayPal once belonged to eBay.',
  },
  coin: {
    tagline: 'Crypto exchange',
    about: 'A crypto exchange where people buy and sell Bitcoin and other coins. Its business rises and falls with crypto prices.',
    funFact: 'Coinbase was the first big crypto company on the stock market.',
  },
  hood: {
    tagline: 'Commission-free trading',
    about: 'An app that made stock and crypto trading free and easy for young investors. Very sensitive to market hype.',
    funFact: 'Robinhood played a starring role in the 2021 meme-stock craze.',
  },
};

export const SECTOR_STYLE: Record<Sector, { emoji: string; bg: string; ink: string }> = {
  Tech: { emoji: '💻', bg: 'var(--cy-cyan)', ink: '#06303a' },
  Retail: { emoji: '🛍️', bg: 'var(--cy-orange)', ink: '#3d1a00' },
  'Food & Bev': { emoji: '🍔', bg: 'var(--cy-yellow)', ink: '#3a2c00' },
  Auto: { emoji: '🚗', bg: 'var(--cy-pink)', ink: '#3d0016' },
  Entertainment: { emoji: '🎬', bg: 'var(--cy-violet)', ink: '#ffffff' },
  Finance: { emoji: '💳', bg: 'var(--cy-lime)', ink: '#1f3300' },
};
