/**
 * 前后端字段编码映射
 * 前端使用语义化枚举，后端使用数字编码
 */
import {
  FindTab,
  PublishType,
  SettlementMethod,
} from '../types/recruitment';
import type { RegionTreeNode } from './types';

// ===== 招聘类别 jobCategory =====
// 前端 FindTab -> 后端 jobCategory
// local / out_of_town 都属于「国内」(1)，通过 regionType 区分本地/外地
export const FIND_TAB_TO_JOB_CATEGORY: Record<FindTab, number> = {
  local: 1,
  out_of_town: 1,
  overseas: 2,
  temporary: 3,
};

export const FIND_TAB_TO_REGION_TYPE: Record<FindTab, number | undefined> = {
  local: 1, // 本地
  out_of_town: 2, // 外地
  overseas: undefined, // 出国不区分
  temporary: undefined, // 零工不区分
};

// 后端 jobCategory + regionType -> 前端 FindTab
export function toFindTab(
  jobCategory: number,
  regionType: number | undefined
): FindTab {
  if (jobCategory === 2) return 'overseas';
  if (jobCategory === 3) return 'temporary';
  // 国内
  return regionType === 2 ? 'out_of_town' : 'local';
}

// ===== 发布类型 publishType =====
export const PUBLISH_TYPE_TO_CODE: Record<PublishType, number> = {
  text: 1,
  image: 2,
  video: 3,
};

export const CODE_TO_PUBLISH_TYPE: Record<number, PublishType> = {
  1: 'text',
  2: 'image',
  3: 'video',
};

// ===== 结算方式 settlementMethod =====
export const SETTLEMENT_TO_CODE: Record<SettlementMethod, number> = {
  日结: 1,
  周结: 2,
  月结: 3,
  完工结: 4,
  面议: 5,
};

export const CODE_TO_SETTLEMENT: Record<number, SettlementMethod> = {
  1: '日结',
  2: '周结',
  3: '月结',
  4: '完工结',
  5: '面议',
};

// ===== 薪资单位 salaryUnit =====
// 0不适用，1月，2天，3小时，4班
export const CODE_TO_SALARY_UNIT: Record<number, string> = {
  0: '',
  1: '元/月',
  2: '元/天',
  3: '元/小时',
  4: '元/班',
};

export const SALARY_UNIT_TO_CODE: Record<string, number> = {
  '元/月': 1,
  '元/天': 2,
  '元/小时': 3,
  '元/班': 4,
  计件: 0,
};

// ===== 福利 welfareCodes =====
// 1包吃，2包住，3社保，4白班，5空调车间，6交通补贴，7按时发薪，8带薪培训
export const WELFARE_CODE_TO_LABEL: Record<number, string> = {
  1: '包吃',
  2: '包住',
  3: '交社保',
  4: '长白班',
  5: '空调车间',
  6: '报销路费',
  7: '按时发薪',
  8: '带薪培训',
};

export const WELFARE_LABEL_TO_CODE: Record<string, number> = {
  包吃: 1,
  包住: 2,
  交社保: 3,
  长白班: 4,
  空调车间: 5,
  报销路费: 6,
  按时发薪: 7,
  带薪培训: 8,
};

// ===== 公告类型 noticeType =====
// 1系统公告，2招聘政策，3重要通知
export const CODE_TO_NOTICE_CATEGORY: Record<number, string> = {
  1: '系统通知',
  2: '招工政策',
  3: '重要公告',
};

// ===== 临沂行政区编码 =====
// 接口 /app/region/tree 未加载时的兜底；实际区县以接口返回为准。
export const LINYI_PROVINCE_CODE = 370000; // 山东省
export const LINYI_CITY_CODE = 371300; // 临沂市
export const LINYI_DISTRICT_CODES: Partial<Record<string, number>> = {
  兰山区: 371302,
  罗庄区: 371311,
  河东区: 371312,
  沂南县: 371321,
  郯城县: 371322,
  沂水县: 371323,
  兰陵县: 371324,
  费县: 371325,
  平邑县: 371326,
  莒南县: 371327,
  蒙阴县: 371328,
  临沭县: 371329,
};

/**
 * 从 /app/region/tree 返回的行政区树中取临沂市下辖区县（名称 + 编码）。
 * 只显示接口实际返回的区县，不再展示高新区、沂河新区等功能区。
 */
export function linyiDistrictsFromTree(tree: RegionTreeNode[]): {
  name: string;
  code: number;
}[] {
  const shandong = tree.find((p) => p.name === '山东省' || p.code === 370000);
  const linyi = shandong?.children?.find(
    (c) => c.name === '临沂市' || c.code === 371300
  );
  return (linyi?.children ?? []).map((d) => ({ name: d.name, code: d.code }));
}

// ===== 薪资格式化 =====
export function formatSalary(
  min: number,
  max: number,
  unit: number
): string {
  const unitStr = CODE_TO_SALARY_UNIT[unit] ?? '';
  if (min && max && min !== max) {
    return `${min} - ${max} ${unitStr}`.trim();
  }
  const val = min || max;
  if (val) {
    return `${val} ${unitStr}`.trim();
  }
  return '面议';
}
