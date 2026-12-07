import { z } from 'zod';

/**
 * 圣诞许愿卡问卷（10 题）。
 * 兼容性约定：已上线的选项文本一律不改不删，只追加；新增题目均可选并带默认值，
 * 以保证数据库里旧的 answers_json 仍能通过校验。
 */

export const GIFT_VIBE_OPTIONS = [
  '实用日常',
  '颜值治愈',
  '好吃好喝',
  '搞怪有趣',
  '居家氛围',
  '温暖陪伴',
  '精致仪式感',
  '小众设计感',
  '数码科技小物',
  '自我提升学习',
  '健康养生',
  '有纪念意义',
  '手作心意',
] as const;

export const DAILY_SCENES_OPTIONS = [
  '打工续命',
  '宅家追剧打游戏',
  '咖啡茶饮党',
  '户外运动旅行',
  '阅读手作画画',
  '爱吃爱下厨',
  '宠物或植物陪伴',
  '通勤路上',
  '学生党自习',
  '经常出差',
  '熬夜修仙',
  '早起自律',
  '独居生活',
  '热衷社交聚会',
] as const;

export const INTEREST_OPTIONS = [
  '动漫二次元',
  '游戏电竞',
  '音乐演出',
  '电影剧集',
  '摄影拍照',
  '健身瑜伽',
  '露营徒步',
  '桌游剧本杀',
  '文具手账',
  '拼装模型乐高',
  '美妆护肤',
  '数码科技',
  '美食探店',
  '烘焙甜品',
  '园艺多肉',
  '猫猫狗狗',
  '旅行打卡',
  '盲盒潮玩',
] as const;

export const AESTHETIC_STYLE_OPTIONS = [
  '暖系复古可爱',
  '干净极简耐看',
  '亮眼撞色活泼',
  '酷飒暗黑质感',
  '日系原木森系',
  '法式浪漫奶油',
  '国风新中式',
  '美式复古工业',
  '梦幻少女粉',
  '赛博机能科技',
  '都可以看缘分',
] as const;

export const COLOR_PREF_OPTIONS = [
  '奶油白米色',
  '圣诞红',
  '森林绿',
  '雾霾蓝',
  '黑白灰',
  '粉紫马卡龙',
  '大地棕咖',
  '明黄暖橙',
  '没有偏好',
] as const;

export const SCENT_FOOD_PREF_OPTIONS = [
  '喜欢香薰与护手霜',
  '喜欢香薰蜡烛与扩香',
  '香味敏感尽量别送香氛',
  '偏爱咖啡茶饮零食',
  '爱甜食甜品',
  '爱咸辣零食',
  '控糖健身中',
  '喜欢小酒微醺',
  '不碰咖啡因',
  '对吃喝无感更爱小物',
] as const;

export const SIZE_AVOID_OPTIONS = [
  '别送衣物鞋帽',
  '别送大件占地方的',
  '别送毛绒玩具',
  '别送杯子水壶',
  '别送摆件装饰品',
  '别送易碎品',
  '别送护肤化妆品',
  '别送书籍',
  '别送吃的喝的',
  '别送需要充电的',
  '暂无特别限制',
] as const;

/** 互斥的“无所谓”选项：选中它会清空同题其他选项，反之亦然。 */
export const EXCLUSIVE_OPTIONS: readonly string[] = ['暂无特别限制', '没有偏好'];

const toArray = (value: unknown) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) return [value];
  return value;
};

export const questionnaireSchema = z.object({
  gift_vibe: z
    .array(z.enum(GIFT_VIBE_OPTIONS))
    .min(1, 'Q1 请至少选择 1 项礼物感觉')
    .max(3, 'Q1 最多选择 3 项'),
  daily_scenes: z
    .array(z.enum(DAILY_SCENES_OPTIONS))
    .min(1, 'Q2 请至少选择 1 项日常场景')
    .max(3, 'Q2 最多选择 3 项'),
  interest_tags: z
    .array(z.enum(INTEREST_OPTIONS))
    .max(4, 'Q3 最多选择 4 项兴趣')
    .default([]),
  aesthetic_style: z.enum(AESTHETIC_STYLE_OPTIONS, {
    errorMap: () => ({ message: 'Q4 请选择你的审美画风' }),
  }),
  color_prefs: z
    .array(z.enum(COLOR_PREF_OPTIONS))
    .max(3, 'Q5 最多选择 3 种颜色')
    .default([]),
  // 旧版为单选字符串，读取时自动包装为数组
  scent_food_pref: z.preprocess(
    toArray,
    z
      .array(z.enum(SCENT_FOOD_PREF_OPTIONS), {
        errorMap: () => ({ message: 'Q6 请选择香氛和吃喝偏好' }),
      })
      .min(1, 'Q6 请至少选择 1 项香氛和吃喝偏好')
      .max(3, 'Q6 最多选择 3 项'),
  ),
  size_avoid_tags: z
    .array(z.enum(SIZE_AVOID_OPTIONS))
    .max(4, 'Q7 最多选择 4 项避开形态'),
  absolute_taboos: z
    .string()
    .trim()
    .min(1, 'Q8 请填写绝对雷区（若无特殊禁忌可写“暂无特别禁忌”）')
    .max(120, 'Q8 请控制在 120 字以内'),
  recent_wishlist_hint: z
    .string()
    .trim()
    .min(1, 'Q9 请写下近期的小烦恼或想拥有的小确幸')
    .max(180, 'Q9 请控制在 180 字以内'),
  vibe_keywords: z
    .string()
    .trim()
    .min(1, 'Q10 请用 3 个关键词或一句话形容最近的自己')
    .max(100, 'Q10 请控制在 100 字以内'),
});

export type QuestionnaireAnswers = z.infer<typeof questionnaireSchema>;

/**
 * 解析数据库中存储的 answers_json（兼容旧版结构）。解析失败返回 null。
 */
export function parseStoredAnswers(answersJson: string): QuestionnaireAnswers | null {
  try {
    const parsed = questionnaireSchema.safeParse(JSON.parse(answersJson) as unknown);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
