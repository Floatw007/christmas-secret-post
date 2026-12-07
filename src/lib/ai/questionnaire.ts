import { z } from 'zod';

export const GIFT_VIBE_OPTIONS = [
  '实用日常',
  '颜值治愈',
  '好吃好喝',
  '搞怪有趣',
  '居家氛围',
  '温暖陪伴',
] as const;

export const DAILY_SCENES_OPTIONS = [
  '打工续命',
  '宅家追剧打游戏',
  '咖啡茶饮党',
  '户外运动旅行',
  '阅读手作画画',
  '爱吃爱下厨',
  '宠物或植物陪伴',
] as const;

export const AESTHETIC_STYLE_OPTIONS = [
  '暖系复古可爱',
  '干净极简耐看',
  '亮眼撞色活泼',
  '酷飒暗黑质感',
  '都可以看缘分',
] as const;

export const SCENT_FOOD_PREF_OPTIONS = [
  '喜欢香薰与护手霜',
  '偏爱咖啡茶饮零食',
  '香味敏感尽量别送香氛',
  '对吃喝无感更爱小物',
] as const;

export const SIZE_AVOID_OPTIONS = [
  '别送衣物鞋帽',
  '别送大件占地方的',
  '别送毛绒玩具',
  '别送杯子水壶',
  '暂无特别限制',
] as const;

export const questionnaireSchema = z.object({
  gift_vibe: z
    .array(z.enum(GIFT_VIBE_OPTIONS))
    .min(1, 'Q1 请至少选择 1 项礼物感觉')
    .max(3, 'Q1 最多选择 3 项'),
  daily_scenes: z
    .array(z.enum(DAILY_SCENES_OPTIONS))
    .min(1, 'Q2 请至少选择 1 项日常场景')
    .max(3, 'Q2 最多选择 3 项'),
  aesthetic_style: z.enum(AESTHETIC_STYLE_OPTIONS, {
    errorMap: () => ({ message: 'Q3 请选择你的审美画风' }),
  }),
  scent_food_pref: z.enum(SCENT_FOOD_PREF_OPTIONS, {
    errorMap: () => ({ message: 'Q4 请选择香氛和吃喝偏好' }),
  }),
  size_avoid_tags: z
    .array(z.enum(SIZE_AVOID_OPTIONS))
    .max(3, 'Q5 最多选择 3 项避开形态'),
  absolute_taboos: z
    .string()
    .trim()
    .min(1, 'Q6 请填写绝对雷区（若无特殊禁忌可写“暂无特别禁忌”）')
    .max(120, 'Q6 请控制在 120 字以内'),
  recent_wishlist_hint: z
    .string()
    .trim()
    .min(1, 'Q7 请写下近期的小烦恼或想拥有的小确幸')
    .max(180, 'Q7 请控制在 180 字以内'),
  vibe_keywords: z
    .string()
    .trim()
    .min(1, 'Q8 请用 3 个关键词或一句话形容最近的自己')
    .max(100, 'Q8 请控制在 100 字以内'),
});

export type QuestionnaireAnswers = z.infer<typeof questionnaireSchema>;
