import type { BiasIconKey } from '../components/BiasIcons';

// Beginner-friendly explanations shown on the Learn page and included in the
// downloadable report PDF. Pure static copy, not read by any engine file.

export interface LearnTopic {
  icon: BiasIconKey;
  name: string;
  explanation: string;
}

export const LEARN_TOPICS: LearnTopic[] = [
  {
    icon: 'fomo',
    name: 'FOMO (Fear of Missing Out)',
    explanation:
      "FOMO is buying something just because everyone else seems to be making money from it. It feels like you're missing a sure thing, but by the time you notice a rally, you're often buying in near the top.",
  },
  {
    icon: 'panicSelling',
    name: 'Panic Selling',
    explanation:
      "Panic selling is dumping an investment the moment things get scary, without stopping to think it through. It usually locks in a loss right near the bottom. The exact moment fear is highest is often the worst time to sell.",
  },
  {
    icon: 'lossAversion',
    name: 'Loss Aversion',
    explanation:
      "Loss aversion is when losing money hurts more than gaining the same amount feels good. This can make you hold onto a losing position for too long, hoping it'll bounce back so you never have to 'lock in' the loss.",
  },
  {
    icon: 'overconfidence',
    name: 'Overconfidence',
    explanation:
      "Overconfidence shows up after a winning streak. You start trading bigger and more often, assuming you've figured out the market. A few good calls in a row doesn't mean the next one is guaranteed.",
  },
  {
    icon: 'sunkCost',
    name: 'Sunk Cost Fallacy',
    explanation:
      "The sunk cost fallacy is throwing more money into something just because you've already put money in, not because it's actually a good idea now. Money you've already spent is gone either way. It shouldn't decide what you do next.",
  },
  {
    icon: 'familiarity',
    name: 'Familiarity Bias',
    explanation:
      "Familiarity bias is sticking with brands or companies you personally love or use, even when the numbers say something else. Liking a product doesn't automatically make it a good investment.",
  },
];
