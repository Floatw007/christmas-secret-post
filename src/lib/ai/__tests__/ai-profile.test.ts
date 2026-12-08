import { describe, expect, it } from 'vitest';
import {
  buildProfilePromptMessages,
  containsIdentityLeak,
  generateAiProfile,
  scanProfileForPii,
  type AiProfile,
} from '@/lib/ai/profile';
import {
  parseStoredAnswers,
  questionnaireSchema,
  type QuestionnaireAnswers,
} from '@/lib/ai/questionnaire';
import { DomainError } from '@/lib/permissions/service';

const SAMPLE_ANSWERS: QuestionnaireAnswers = {
  gift_vibe: ['实用日常', '颜值治愈'],
  daily_scenes: ['打工续命', '咖啡茶饮党'],
  interest_tags: ['文具手账', '电影剧集'],
  interest_detail: '最近迷上拼微缩木屋和看是枝裕和的电影',
  aesthetic_style: '暖系复古可爱',
  color_prefs: ['森林绿', '奶油白米色'],
  scent_food_pref: ['偏爱咖啡茶饮零食'],
  size_avoid_tags: ['别送杯子水壶'],
  absolute_taboos: '对芒果过敏，不要太占桌面空间的摆件',
  recent_wishlist_hint: '冬天在工位手冷，想喝热乎乎但不用洗太多器具的饮品',
  vibe_keywords: '慢热、爱咖啡、冬天怕冷',
};

const VALID_PROFILE: AiProfile = {
  persona_title: '雪夜热可可收藏家',
  bio_summary:
    '这是一位偏爱暖系复古氛围的冬日咖啡党，平日里忙碌工作时最享受一杯温热饮品带来的轻巧治愈感，偏爱小巧实用又不占空间的生活小物。',
  trait_stickers: ['咖啡续命', '暖系复古控', '冬日怕冷星人', '实用治愈派'],
  gift_ideas: [
    {
      title: '恒温小杯垫或迷你暖手宝',
      reason: '贴合冬天工位怕冷和热饮需求，体积小巧好收纳。',
      price_hint: '80~150 元',
      tag: '实用',
    },
    {
      title: '精品挂耳咖啡圣诞礼盒',
      reason: '日常咖啡刚需，冲泡方便不需要复杂清洗器具。',
      price_hint: '80~130 元',
      tag: '吃喝',
    },
    {
      title: '复古绒面毛线保暖袜礼盒',
      reason: '暖系复古配色很戳审美，冬日宅家或通勤都实穿。',
      price_hint: '70~120 元',
      tag: '治愈',
    },
    {
      title: '迷你黄油饼干铁盒装',
      reason: '铁盒颜值高且可二次收纳小物，完全避开杯具和芒果。',
      price_hint: '80~120 元',
      tag: '氛围',
    },
  ],
  taboo_alert: '切忌送芒果相关食品、任何杯子水壶以及占地较大的桌面摆件。',
  wrapping_tip: '建议用牛皮纸配墨绿丝带包装，附一张手写小雪人卡片。',
};

describe('questionnaire validation, AI generation & PII scan', () => {
  it('validates the 10-question schema without multi-select max caps and enforces text limits', () => {
    expect(questionnaireSchema.safeParse(SAMPLE_ANSWERS).success).toBe(true);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        interest_tags: ['动漫二次元', '游戏电竞', '音乐演出', '电影剧集', '摄影拍照'],
      }).success,
    ).toBe(true);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        daily_scenes: ['打工续命', '宅家追剧打游戏', '咖啡茶饮党', '户外运动旅行'],
      }).success,
    ).toBe(true);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        scent_food_pref: [],
      }).success,
    ).toBe(false);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        gift_vibe: [],
      }).success,
    ).toBe(false);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        interest_detail: 'a'.repeat(181),
      }).success,
    ).toBe(false);

    expect(
      questionnaireSchema.safeParse({
        ...SAMPLE_ANSWERS,
        absolute_taboos: 'a'.repeat(121),
      }).success,
    ).toBe(false);
  });

  it('enforces gender-neutral TA pronouns and includes Q3/Q5 answers and interest_detail in prompt messages', () => {
    const [systemMsg, userMsg] = buildProfilePromptMessages(SAMPLE_ANSWERS, '80~150 元');
    expect(systemMsg.content).toContain('TA');
    expect(systemMsg.content).toContain('严禁猜测或暗示性别');
    expect(systemMsg.content).toContain('绝不出现「他」「她」');
    expect(userMsg.content).toContain('文具手账、电影剧集');
    expect(userMsg.content).toContain('最近迷上拼微缩木屋和看是枝裕和的电影');
    expect(userMsg.content).toContain('森林绿、奶油白米色');
  });

  it('normalizes legacy stored answers (single-select scent, missing new questions)', () => {
    const legacy = {
      gift_vibe: ['实用日常'],
      daily_scenes: ['打工续命'],
      aesthetic_style: '干净极简耐看',
      scent_food_pref: '喜欢香薰与护手霜',
      size_avoid_tags: [],
      absolute_taboos: '暂无特别禁忌',
      recent_wishlist_hint: '想要一盏床头小夜灯',
      vibe_keywords: '松弛',
    };
    const parsed = parseStoredAnswers(JSON.stringify(legacy));
    expect(parsed).not.toBeNull();
    expect(parsed?.scent_food_pref).toEqual(['喜欢香薰与护手霜']);
    expect(parsed?.interest_tags).toEqual([]);
    expect(parsed?.interest_detail).toEqual('');
    expect(parsed?.color_prefs).toEqual([]);
    expect(parseStoredAnswers('{ broken json')).toBeNull();
  });

  it('parses fenced JSON, retries malformed responses, and falls back when response_format is unsupported', async () => {
    // 1. Markdown-fenced JSON after 1 malformed attempt
    let callCount = 0;
    const retryFetch: typeof fetch = async () => {
      callCount += 1;
      const content =
        callCount === 1
          ? 'not valid json'
          : `\`\`\`json\n${JSON.stringify(VALID_PROFILE)}\n\`\`\``;
      return new Response(
        JSON.stringify({ choices: [{ message: { content } }] }),
        { status: 200 },
      );
    };

    const retried = await generateAiProfile({
      answers: SAMPLE_ANSWERS,
      budgetHint: '80~150 元',
      config: { apiKey: 'test-key', baseUrl: 'https://mock.llm/v1', model: 'deepseek-v4.1-flash' },
      fetchImpl: retryFetch,
    });
    expect(callCount).toBe(2);
    expect(retried.persona_title).toBe(VALID_PROFILE.persona_title);

    // 2. Downgrade when upstream rejects response_format with 400
    let usedResponseFormatCount = 0;
    const fallbackFetch: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { response_format?: unknown };
      if (body.response_format) {
        usedResponseFormatCount += 1;
        return new Response('Unsupported parameter: response_format', { status: 400 });
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify(VALID_PROFILE) } }] }),
        { status: 200 },
      );
    };

    const downgraded = await generateAiProfile({
      answers: SAMPLE_ANSWERS,
      budgetHint: '80~150 元',
      config: { apiKey: 'test-key' },
      fetchImpl: fallbackFetch,
    });
    expect(usedResponseFormatCount).toBe(1);
    expect(downgraded.gift_ideas).toHaveLength(4);
  });

  it('throws 503 when LLM_API_KEY is missing', async () => {
    const previousKey = process.env.LLM_API_KEY;
    process.env.LLM_API_KEY = '';
    try {
      await expect(
        generateAiProfile({
          answers: SAMPLE_ANSWERS,
          budgetHint: '80~150 元',
          config: { apiKey: '' },
        }),
      ).rejects.toMatchObject({ status: 503 } satisfies Partial<DomainError>);
    } finally {
      if (previousKey === undefined) {
        delete process.env.LLM_API_KEY;
      } else {
        process.env.LLM_API_KEY = previousKey;
      }
    }
  });

  it('detects real_name and username leaks in AI profile and note text', () => {
    const identities = [
      { realName: '林小红', username: 'alice_lin' },
      { realName: '王小明', username: 'bob' },
    ];

    expect(containsIdentityLeak('悄悄问一下林小红喜欢什么颜色', identities)).toEqual(['林小红']);
    expect(containsIdentityLeak('Ask ALICE_LIN about size', identities)).toEqual(['alice_lin']);

    const cleanScan = scanProfileForPii(VALID_PROFILE, identities);
    expect(cleanScan.hasWarning).toBe(false);

    const leakyProfile: AiProfile = {
      ...VALID_PROFILE,
      bio_summary: '王小明平时很喜欢喝冰美式，也喜欢收集复古贴纸和好看的笔记本。',
    };
    const leakyScan = scanProfileForPii(leakyProfile, identities);
    expect(leakyScan.hasWarning).toBe(true);
    expect(leakyScan.matchedTerms).toContain('王小明');
  });
});
