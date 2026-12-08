import { z } from 'zod';
import { type QuestionnaireAnswers } from '@/lib/ai/questionnaire';
import { DomainError } from '@/lib/permissions/service';

export const GIFT_IDEA_TAG_OPTIONS = ['实用', '治愈', '氛围', '吃喝', '惊喜'] as const;

export const giftIdeaSchema = z.object({
  title: z.string().trim().min(2).max(40),
  reason: z.string().trim().min(8).max(120),
  price_hint: z.string().trim().min(1).max(40),
  tag: z.enum(GIFT_IDEA_TAG_OPTIONS),
});

export const aiProfileSchema = z.object({
  persona_title: z.string().trim().min(2).max(30),
  bio_summary: z.string().trim().min(20).max(260),
  trait_stickers: z.array(z.string().trim().min(1).max(16)).min(3).max(6),
  gift_ideas: z.array(giftIdeaSchema).min(3).max(5),
  taboo_alert: z.string().trim().min(2).max(200),
  wrapping_tip: z.string().trim().min(4).max(100),
});

export type AiProfile = z.infer<typeof aiProfileSchema>;

export interface IdentityTermTarget {
  realName: string;
  username: string;
}

export interface LlmConfig {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
}

/**
 * Check whether free text leaks any participant real_name (len>=2) or username.
 */
export function containsIdentityLeak(
  text: string,
  identities: IdentityTermTarget[],
): string[] {
  const normalizedText = text.toLowerCase();
  const matched = new Set<string>();

  for (const identity of identities) {
    const realName = identity.realName.trim();
    if (realName.length >= 2 && normalizedText.includes(realName.toLowerCase())) {
      matched.add(realName);
    }

    const username = identity.username.trim();
    if (username.length >= 2 && normalizedText.includes(username.toLowerCase())) {
      matched.add(username);
    }
  }

  return Array.from(matched);
}

/**
 * Scan every text field inside an AI profile for accidental identity leaks.
 */
export function scanProfileForPii(
  profile: AiProfile,
  identities: IdentityTermTarget[],
): { hasWarning: boolean; matchedTerms: string[] } {
  const allText = [
    profile.persona_title,
    profile.bio_summary,
    ...profile.trait_stickers,
    ...profile.gift_ideas.flatMap((item) => [item.title, item.reason, item.price_hint, item.tag]),
    profile.taboo_alert,
    profile.wrapping_tip,
  ].join('\n');

  const matchedTerms = containsIdentityLeak(allText, identities);
  return {
    hasWarning: matchedTerms.length > 0,
    matchedTerms,
  };
}

/**
 * Build system & user chat messages enforcing anonymity and strict JSON output.
 */
export function buildProfilePromptMessages(
  answers: QuestionnaireAnswers,
  budgetHint: string,
): Array<{ role: 'system' | 'user'; content: string }> {
  const systemPrompt = [
    '你是「2026 圣诞秘密邮局」的档案整理精灵，负责把朋友的圣诞许愿信改写为温暖可爱、充满冬日手账感且绝对匿名的收礼人档案。',
    '必须严格遵守以下铁律：',
    '1. 绝对匿名与中性称呼：严禁出现任何人名、英文名、微信号、公司/学校/地名、具体职业头衔或原句照抄；抹除个人口癖，统一改写为温暖轻盈的第三人称档案口吻；严禁猜测或暗示性别，全文统一使用「TA」或「这位朋友」，绝不出现「他」「她」「男生」「女生」「小姐姐」「小哥哥」等性别代词或称谓。',
    '2. 精准避雷：严格合并 Q6/Q7/Q8 的忌口、过敏、香味敏感与避开形态，绝不能推荐与禁忌冲突的礼物；若偏好与禁忌矛盾，一律以避雷优先。',
    `3. 预算对齐：参考聚会礼物预算区间「${budgetHint}」，所有礼物建议必须贴合该区间且具体可购买（避免空泛大类）。`,
    '4. 个性化：综合兴趣及补充细节、审美画风与喜欢的颜色给出建议，4 条礼物尽量覆盖不同 tag，并至少有 1 条直接回应 Q9 的小烦恼或小确幸。',
    '5. 仅输出合法 JSON 对象，不要附加任何说明文字或 Markdown 解释。JSON 字段要求：',
    '{',
    '  "persona_title": "6~12字可爱冬日称号",',
    '  "bio_summary": "80~120字温暖可爱的第三人称人物小传（统一用「TA」称呼，严禁出现「他」「她」或猜测性别）",',
    '  "trait_stickers": ["3~6个短关键词贴纸，每个不超过12字"],',
    '  "gift_ideas": [',
    '    { "title": "8~18字具体礼物方向", "reason": "30~55字推荐理由", "price_hint": "对齐参考预算", "tag": "实用|治愈|氛围|吃喝|惊喜" }',
    '  ] (固定4条),',
    '  "taboo_alert": "一句醒目清晰的避雷汇总",',
    '  "wrapping_tip": "20~40字可爱包装或贺卡配色建议"',
    '}',
  ].join('\n');

  const listOrNone = (items: readonly string[], fallback: string) =>
    items.length ? items.join('、') : fallback;

  const interestDetail = answers.interest_detail?.trim();

  const userPrompt = [
    '请根据以下圣诞许愿问卷生成 JSON 档案：',
    `- Q1 喜欢的礼物感觉：${answers.gift_vibe.join('、')}`,
    `- Q2 最近常出现的生活场景：${answers.daily_scenes.join('、')}`,
    `- Q3 兴趣小宇宙：${listOrNone(answers.interest_tags, '未填写')}`,
    interestDetail ? `- Q3 兴趣补充细节：${interestDetail}` : '',
    `- Q4 偏爱的审美画风：${answers.aesthetic_style}`,
    `- Q5 喜欢的颜色：${listOrNone(answers.color_prefs, '没有偏好')}`,
    `- Q6 香氛与入口小食偏好：${answers.scent_food_pref.join('、')}`,
    `- Q7 想提前避开的礼物形态：${listOrNone(answers.size_avoid_tags, '暂无特别限制')}`,
    `- Q8 绝对雷区/千万别送：${answers.absolute_taboos}`,
    `- Q9 近期小烦恼或小确幸：${answers.recent_wishlist_hint}`,
    `- Q10 3个关键词或一句话形容最近状态：${answers.vibe_keywords}`,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

async function callChatCompletions(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  messages: Array<{ role: 'system' | 'user'; content: string }>;
  useResponseFormat: boolean;
  fetchImpl: typeof fetch;
}): Promise<{ ok: boolean; status: number; bodyText: string; content: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  try {
    const endpoint = `${params.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const payload: Record<string, unknown> = {
      model: params.model,
      messages: params.messages,
      temperature: 0.7,
    };
    if (params.useResponseFormat) {
      payload.response_format = { type: 'json_object' };
    }

    const res = await params.fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const bodyText = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, bodyText, content: null };
    }

    const json = JSON.parse(bodyText) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? null;
    return { ok: true, status: res.status, bodyText, content };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new DomainError(504, 'AI 画像生成超时，请稍后重试。');
    }
    throw new DomainError(502, '连接 AI 画像服务失败，请稍后重试。');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call the OpenAI-compatible LLM API (OpenCode / DeepSeek v4.1 Flash) to generate a validated AiProfile.
 */
export async function generateAiProfile(params: {
  answers: QuestionnaireAnswers;
  budgetHint: string;
  config?: LlmConfig;
  fetchImpl?: typeof fetch;
}): Promise<AiProfile> {
  const baseUrl =
    (params.config?.baseUrl ?? process.env.LLM_BASE_URL ?? 'https://opencode.ai/zen/v1').trim();
  const apiKey = (params.config?.apiKey ?? process.env.LLM_API_KEY ?? '').trim();
  const model = (params.config?.model ?? process.env.LLM_MODEL ?? 'deepseek-v4.1-flash').trim();
  const timeoutMs = params.config?.timeoutMs ?? 25_000;
  const fetchImpl = params.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new DomainError(503, 'AI 画像服务尚未配置 API Key，请联系邮局长检查服务器配置。');
  }

  let messages = buildProfilePromptMessages(params.answers, params.budgetHint);
  let useResponseFormat = true;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let completion = await callChatCompletions({
      baseUrl,
      apiKey,
      model,
      timeoutMs,
      messages,
      useResponseFormat,
      fetchImpl,
    });

    if (
      !completion.ok &&
      completion.status === 400 &&
      useResponseFormat &&
      /response_format/i.test(completion.bodyText)
    ) {
      useResponseFormat = false;
      completion = await callChatCompletions({
        baseUrl,
        apiKey,
        model,
        timeoutMs,
        messages,
        useResponseFormat: false,
        fetchImpl,
      });
    }

    if (!completion.ok || !completion.content) {
      if (attempt === 1) {
        throw new DomainError(502, 'AI 生成圣诞档案失败，请稍后重试。');
      }
      continue;
    }

    try {
      const cleaned = stripJsonFences(completion.content);
      const parsedJson = JSON.parse(cleaned) as unknown;
      const validated = aiProfileSchema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }
    } catch {
      // Retry once with explicit schema correction hint
    }

    messages = [
      ...messages,
      {
        role: 'user',
        content:
          '上一次输出未通过 JSON 结构校验。请严格只返回纯 JSON 对象，确保 gift_ideas 为 3~5 条、tag 属于 实用/治愈/氛围/吃喝/惊喜、且所有字段长度符合要求。',
      },
    ];
  }

  throw new DomainError(502, 'AI 生成圣诞档案失败，请稍后重试。');
}
