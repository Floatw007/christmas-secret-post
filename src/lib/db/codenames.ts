import { randomInt } from 'node:crypto';

export const CHRISTMAS_CODENAMES: readonly string[] = [
  '肉桂热红酒',
  '壁炉小松果',
  '雪夜驯鹿邮差',
  '姜饼屋门童',
  '铃铛小雪人',
  '焦糖烤栗子',
  '松枝火漆印',
  '热可可棉花糖',
  '拐杖糖信使',
  '冬青浆果冻',
  '北极星邮票',
  '绒袜小精灵',
  '奶油苹果派',
  '雪橇铃儿响',
  '橡木小木屋',
  '红丝绒邮袋',
  '蜜橘热香料',
  '雪花玻璃球',
  '圣诞树顶星',
  '香草姜饼人',
  '初雪毛线帽',
  '榛果黑森林',
  '午夜壁炉猫',
  '暖绒小手套',
  '金箔圣诞卡',
  '松针蜡烛台',
  '糖霜小麋鹿',
  '冬日邮筒长',
  '红莓燕麦饼',
  '槲寄生书签',
  '雪松明信片',
  '可可粉雪人',
  '星芒牛皮纸',
  '暖阳小刺猬',
  '铃兰许愿瓶',
  '冬夜糖炒栗',
];

const PASSWORD_WORDS = ['snow', 'pine', 'bell', 'star', 'gift', 'coco', 'mint', 'warm'] as const;
const SAFE_DIGITS = '23456789';

/**
 * Pick an unused codename from the festive pool, appending a suffix if exhausted.
 */
export function pickUnusedCodename(usedCodenames: Set<string>): string {
  const available = CHRISTMAS_CODENAMES.filter((name) => !usedCodenames.has(name));
  if (available.length > 0) {
    return available[randomInt(available.length)];
  }
  let index = 1;
  while (true) {
    const candidate = `圣诞小信使${index}号`;
    if (!usedCodenames.has(candidate)) {
      return candidate;
    }
    index += 1;
  }
}

/**
 * Generate an easy-to-type initial password such as "pine-4829" without 0/1 ambiguity.
 */
export function generateInitialPassword(): string {
  const word = PASSWORD_WORDS[randomInt(PASSWORD_WORDS.length)];
  let digits = '';
  for (let i = 0; i < 4; i += 1) {
    digits += SAFE_DIGITS[randomInt(SAFE_DIGITS.length)];
  }
  return `${word}-${digits}`;
}

/**
 * Build a ready-to-paste WeChat invitation message without exposing any real names or peer info.
 */
export function buildWeChatInviteText(params: {
  appBaseUrl: string;
  username: string;
  password: string;
  partyDate: string;
  budgetHint: string;
}): string {
  const cleanBaseUrl = params.appBaseUrl.replace(/\/+$/, '');
  return [
    '🎄 圣诞秘密邮局已营业！',
    `请用手机打开：${cleanBaseUrl}/login`,
    `你的专属邮票账号：${params.username}`,
    `初始口令：${params.password}`,
    `聚会日期：${params.partyDate} ｜ 参考礼物预算：${params.budgetHint}`,
    '登录后记得填写 10 题圣诞许愿信，拆信和送礼全程严格保密哦~',
  ].join('\n');
}
