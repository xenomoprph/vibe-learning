// 能选哪些模型，各自多贵。
//
// 清单来源：codebuddy 的 --help 里列的可选模型（那是命令行真正认的名单），
// 倍率来自平台模型目录（credits 字段，数字越小越便宜，0 就是免费）。
// 新版本客户端加了模型，这里会漏掉；漏掉时也能手动在 settings.json 里写 model，程序照样认。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// credits：每百万 token 的积分倍率，0 表示免费。tier 只用来排序和上色
const MODELS = [
  { id: 'deepseek-v4-pro', name: 'DeepSeek-V4-Pro', credits: 0.51, tier: 'good', note: '画图稳，实测能出图；一个回答 3-4 分钟' },
  { id: 'deepseek-v4.1-flash', name: 'DeepSeek-V4.1-Flash', credits: 0.11, tier: 'cheap', note: '便宜、快；画复杂图可能敷衍' },
  { id: 'glm-5.3', name: 'GLM-5.3', credits: 0.69, tier: 'good', note: '旗舰，长任务强' },
  { id: 'glm-5.3-flash', name: 'GLM-5.3-Flash', credits: 0.08, tier: 'cheap', note: '很便宜，适合闲聊式问答' },
  { id: 'glm-5.4', name: 'GLM-5.4', credits: 0.69, tier: 'good', note: '多模态旗舰' },
  { id: 'hy4std', name: 'Hy4', credits: 0.29, tier: 'mid', note: '混元旗舰，Agent 与多模态' },
  { id: 'hy4flash', name: 'Hy4-Flash', credits: 0.03, tier: 'cheap', note: '很便宜，日常主力' },
  { id: 'hy4flash-free', name: 'Hy4-Flash 免费版', credits: 0, tier: 'free', note: '不花积分' },
  { id: 'kimi-k3.1-pro', name: 'Kimi-K3.1-Pro', credits: 0.97, tier: 'pricey', note: '强，但贵' },
  { id: 'kimi-k3-1', name: 'Kimi-K3', credits: 1.62, tier: 'pricey', note: '最贵的一档' },
  { id: 'kimi-k2.8-preview', name: 'Kimi-K2.8-Preview', credits: 0.77, tier: 'good', note: '长程任务强' },
  { id: 'space-bunny', name: 'Space-Bunny', credits: 0.08, tier: 'cheap', note: '快，编码强' },
  { id: 'minimax-m3.1-flash', name: 'MiniMax-M3.1-Flash', credits: 0.08, tier: 'cheap', note: '便宜，原生多模态' },
  { id: 'step-5-preview', name: 'Step-5-Preview', credits: 0.33, tier: 'mid', note: '阶跃旗舰' },
  { id: 'mimo-v2.6-pro', name: 'MiMo-V2.6-Pro', credits: 0.13, tier: 'cheap', note: '便宜，推理强' },
  { id: 'fast-model', name: '快速', credits: 0.15, tier: 'cheap', note: '平台按速度分的一档' },
  { id: 'balanced-model', name: '均衡', credits: 0.5, tier: 'mid', note: '平台按均衡分的一档' },
  { id: 'deep-model', name: '极致', credits: 1, tier: 'pricey', note: '平台按深度分的一档' },
];

const TIER_ORDER = { free: 0, cheap: 1, good: 2, mid: 3, pricey: 4 };

// 学习者自己在 codebuddy 里加的自定义模型（走他自己的 API 余额，不花平台积分）
function customModels() {
  const file = path.join(os.homedir(), '.codebuddy', 'models.json');
  let j;
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
  const list = Array.isArray(j?.models) ? j.models : [];
  return list
    .map((m) => ({ id: m?.id, name: m?.name || m?.id, vendor: m?.vendor }))
    .filter((m) => typeof m.id === 'string' && m.id.trim())
    .map((m) => ({
      id: 'custom-local:' + m.id,
      name: m.name + '（自定义）',
      credits: null,
      tier: 'custom',
      note: '走你自己的 API 余额，不花平台积分',
    }));
}

// 给页面用：按便宜到贵排，自定义的放最后
export function listChatModels() {
  const all = [...MODELS].sort((a, b) => (a.credits ?? 0) - (b.credits ?? 0) || TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
  return [...all, ...customModels()];
}

// 这个 id 认不认识（认不认识都要放行，只是用来提示"清单里没有"）
export function isKnownModel(id) {
  const key = String(id || '');
  return MODELS.some((m) => m.id === key) || customModels().some((m) => m.id === key);
}
