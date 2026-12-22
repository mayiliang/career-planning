import { expect, it } from 'vitest';
import { registerComponentContractTests } from '../../test/react-component-contract-suite.js';
import { scoreGraphPrediction } from './assessment/graph-prediction.js';

registerComponentContractTests('JS-03');

it('仅按唯一的原始预测计分，核对程序输出不能充当答卷', () => {
  expect(scoreGraphPrediction('// 原始预测：TFTFFTTFTTTTTFF')).toBe(13);
  expect(scoreGraphPrediction('原始预测：TFFFFTTFTTTTTFF')).toBe(12);
  expect(scoreGraphPrediction('FTTFFTTFTTTTTFF')).toBeNull();
  expect(scoreGraphPrediction('原始预测：FTTFFTTFTTTTTFF\n原始预测：FTTFFTTFTTTTTFF')).toBeNull();
});
