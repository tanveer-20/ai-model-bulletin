const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/data/modelsData.ts');
let content = fs.readFileSync(filePath, 'utf-8');

const replacements = [
  // GPT-5.6 Sol
  ['predecessor: \'GPT-5.2 / o3-mini\'', 'predecessor: \'GPT-5.5 Terra\''],
  ['leap over GPT-5.2 and o3', 'leap over GPT-5.5 Terra'],
  ['over GPT-5.2', 'over GPT-5.5 Terra'],
  ['72.4% (v5.2)', '80.1% (GPT-5.5)'],

  // Claude Fable 5
  ['predecessor: \'Claude 3.7 Sonnet\'', 'predecessor: \'Claude Fable 4.5\''],
  ['upgrade over Claude 3.7 Sonnet', 'upgrade over Claude Fable 4.5'],
  ['over Claude 3.7 Sonnet (89.2% vs 70.3%)', 'over Claude Fable 4.5 (89.2% vs 81.1%)'],
  ['70.3% (3.7 Sonnet)', '81.1% (Fable 4.5)'],
  ['Replaces Claude 3.7 Sonnet', 'Replaces Claude Fable 4.5'],

  // Grok 4.6
  ['predecessor: \'Grok 4.0 / Grok 3\'', 'predecessor: \'Grok 4.5\''],
  ['leap over Grok 3 in', 'leap over Grok 4.5 in'],
  ['from 64.5% to 84.8%', 'from 79.2% to 84.8%'],
  ['+20.3% jump', '+5.6% jump'],
  ['over Grok 3', 'over Grok 4.5'],
  ['64.5% (Grok 3)', '79.2% (Grok 4.5)'],

  // Meta Muse Spark
  ['predecessor: \'Llama 4 Vision\'', 'predecessor: \'Meta Muse Gen 1\''],
  ['from Llama 4 Vision', 'from Meta Muse Gen 1'],
  ['over Llama 4 Vision', 'over Meta Muse Gen 1'],
  ['68.3% (Llama 4)', '71.3% (Muse Gen 1)'],

  // Mistral 3 Large
  ['predecessor: \'Mistral Large 2\'', 'predecessor: \'Mistral 2 Large\''],

  // Qwen 3.8 Max
  ['predecessor: \'Qwen 2.5 Max\'', 'predecessor: \'Qwen 3.5 Max\''],
  ['leap over Qwen 2.5 Max', 'leap over Qwen 3.5 Max'],
  ['+39.6% jump', '+12.4% jump'],
  ['over Qwen 2.5 Max (85.4% vs 45.8%)', 'over Qwen 3.5 Max (85.4% vs 73.0%)'],
  ['45.8% (2.5 Max)', '73.0% (3.5 Max)'],

  // Kimi K3
  ['predecessor: \'Kimi k1.5 / Moonshot v1\'', 'predecessor: \'Kimi K2.7\''],
  ['over Kimi k1.5', 'over Kimi K2.7'],
  ['+40% jump', '+15% jump'],
  ['compared to Kimi k1.5', 'compared to Kimi K2.7'],
  ['46.2% (k1.5)', '71.2% (K2.7)']
];

for (const [search, replace] of replacements) {
  content = content.replaceAll(search, replace);
}

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Fixed predecessors in modelsData.ts');
