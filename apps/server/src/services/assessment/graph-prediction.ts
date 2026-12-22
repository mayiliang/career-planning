// js03-graph-v1 的原始作答。规则固定在版本上，核对程序的输出不参与计分。
export function scoreGraphPrediction(answer: string): number | null {
  const lines = answer.split(/\r?\n/).map(line => line.trim().replace(/^\/\/\s*/, ''))
    .filter(line => /^原始预测[：:]/.test(line));
  const prediction = lines[0]?.match(/^原始预测[：:]\s*([TF]{15})$/)?.[1];
  if (lines.length !== 1 || !prediction) return null;
  return [...prediction].filter((value, i) => value === 'FTTFFTTFTTTTTFF'[i]).length;
}
