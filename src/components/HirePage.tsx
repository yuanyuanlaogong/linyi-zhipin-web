import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Image as ImageIcon,
  MapPin,
  QrCode,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { ScanUploadModal } from './ScanUploadModal';
import { assetUrl } from '../utils/assets';
import { submitJob } from '../api/job';
import { uploadFile, fetchRegionTree } from '../api/file';
import { RegionTreeNode } from '../api/types';
import {
  PUBLISH_TYPE_TO_CODE,
  SALARY_UNIT_TO_CODE,
  SETTLEMENT_TO_CODE,
  WELFARE_LABEL_TO_CODE,
  LINYI_PROVINCE_CODE,
  LINYI_CITY_CODE,
  LINYI_DISTRICT_CODES,
} from '../api/mappings';
import { AppJobSubmitRequest } from '../api/types';
import {
  BENEFIT_OPTIONS,
  LINYI_DISTRICTS,
  SETTLEMENT_OPTIONS,
} from '../data/seedData';
import {
  FindTab,
  HireTab,
  JobListing,
  PublishType,
  SettlementMethod,
} from '../types/recruitment';

interface HirePageProps {
  activeTab: HireTab;
  onChangeTab: (tab: HireTab) => void;
  jobs: JobListing[];
  onPublishJob: (job: JobListing) => void;
  onPublishSuccess: (tab: FindTab) => void;
  onViewPublishedJob: (job: JobListing, targetFindTab: FindTab) => void;
}

const SAMPLE_IMAGES = [
  {
    label: '机械装配车间',
    url: assetUrl('/src/assets/images/job_workshop_preview_1796272517031.jpg'),
  },
  {
    label: '临沂物流园区',
    url: assetUrl('/src/assets/images/banner_linyi_logistics_1796272516017.jpg'),
  },
  {
    label: '仓储分拣现场',
    url: assetUrl('/src/assets/images/banner_temp_workers_1796272516266.jpg'),
  },
];

const COPY_TEMPLATES = [
  {
    label: '物流分拣模板',
    title: '兰山物流园直招快递分拣/扫描装车工',
    content:
      '负责物流包裹扫描、按区域分拣装笼、配合传送带码放货物，现场有老员工带教，上手快。',
    hours: '08:00 - 18:30（长白班，月休4天）',
    requirements: '18 - 52 岁，身体健康、服从安排，有物流仓库经验优先。',
  },
  {
    label: '车间普工模板',
    title: '临沂厂区直招操作工/包装质检员',
    content:
      '负责车间成品外观检验、贴标、封箱打包及基础设备看护，工作环境干净整洁，无高空重体力作业。',
    hours: '08:00 - 17:30（加班自愿，加班费另计）',
    requirements: '男女不限，18 - 48 岁，踏实细心，无经验可带薪培训。',
  },
  {
    label: '叉车司机模板',
    title: '临沂商城仓储中心急招电叉司机',
    content:
      '驾驶 3 吨电动叉车完成货物托盘装卸、入库上架及出库备货，库区通道宽敞安全。',
    hours: '07:30 - 18:00（包午晚两餐）',
    requirements: '持有效 N1 叉车证，1 年以上实际叉车操作经验。',
  },
];

/** 从 "6500 - 8000" 或 "220" 这类字符串解析出 min/max 数字 */
function parseSalaryRange(input: string): { min: number; max: number } {
  const nums = (input.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (nums.length === 0) return { min: 0, max: 0 };
  if (nums.length === 1) return { min: nums[0], max: nums[0] };
  return { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]) };
}

export const HirePage: React.FC<HirePageProps> = ({
  activeTab,
  onChangeTab,
  jobs,
  onPublishJob,
  onPublishSuccess,
  onViewPublishedJob,
}) => {
  // 1. 快捷发布招聘（默认临沂） state
  const [publishType, setPublishType] = useState<PublishType>('text');
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobContent, setJobContent] = useState('');
  const [workingHours, setWorkingHours] = useState('08:00 - 18:00（长白班，月休4天）');
  const [locationScope, setLocationScope] = useState<'linyi' | 'other'>('linyi');
  const [linyiDistrict, setLinyiDistrict] = useState('兰山区');
  const [otherCity, setOtherCity] = useState('');
  const [regionTree, setRegionTree] = useState<RegionTreeNode[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [otherProvinceCode, setOtherProvinceCode] = useState<number>();
  const [otherCityCode, setOtherCityCode] = useState<number>();
  const [otherDistrictCode, setOtherDistrictCode] = useState<number>();
  const [detailAddress, setDetailAddress] = useState('临沂市兰山区双岭路物流园');
  const [salaryNum, setSalaryNum] = useState('6500 - 8000');
  const [salaryUnit, setSalaryUnit] = useState<'元/月' | '元/天' | '元/小时' | '计件'>('元/月');
  const [settlementMethod, setSettlementMethod] = useState<SettlementMethod>('月结');
  const [requirements, setRequirements] = useState('18 - 50 岁，身体健康，吃苦耐劳，有相关经验优先。');
  const [otherNotes, setOtherNotes] = useState('');
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>(['包吃', '包住', '按时发薪']);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactWechat, setContactWechat] = useState('');
  const [hidePhonePartial, setHidePhonePartial] = useState(true);
  const [mediaImage, setMediaImage] = useState(SAMPLE_IMAGES[0].url);
  const [mediaVideoUrl, setMediaVideoUrl] = useState('');
  const [mediaCaption, setMediaCaption] = useState('');
  const [mediaFileToken, setMediaFileToken] = useState<string | undefined>();
  const [mediaUploading, setMediaUploading] = useState(false);

  // 2. 国外劳务信息 state
  const [overseasCountry, setOverseasCountry] = useState('新加坡');
  const [overseasTitle, setOverseasTitle] = useState('');
  const [overseasCompany, setOverseasCompany] = useState('');
  const [overseasContent, setOverseasContent] = useState('');
  const [overseasSalary, setOverseasSalary] = useState('15000 - 22000');
  const [overseasSettlement, setOverseasSettlement] = useState<SettlementMethod>('月结');
  const [overseasContract, setOverseasContract] = useState('2年（可续签）');
  const [overseasCycle, setOverseasCycle] = useState('3 - 5 周出境');
  const [overseasRequirements, setOverseasRequirements] = useState('20 - 45 岁，无犯罪记录，体检合格，有对应工种实操经验。');
  const [overseasNotes, setOverseasNotes] = useState('正规工作签证，雇主提供住宿及医疗工伤保险。');
  const [overseasChatEnabled, setOverseasChatEnabled] = useState(true);
  const [overseasContactName, setOverseasContactName] = useState('');
  const [overseasContactPhone, setOverseasContactPhone] = useState('');

  // 3. 临时工（默认临沂） state
  const [tempTitle, setTempTitle] = useState('');
  const [tempCompany, setTempCompany] = useState('');
  const [tempHeadcount, setTempHeadcount] = useState(12);
  const [tempWorkDate, setTempWorkDate] = useState('今日即刻上岗 / 明天 08:00');
  const [tempHours, setTempHours] = useState('08:30 - 18:00（中间休息1小时）');
  const [tempDistrict, setTempDistrict] = useState('兰山区');
  const [tempLocation, setTempLocation] = useState('临沂市兰山区双岭路临沂零工市场集合');
  const [tempWage, setTempWage] = useState('220 元/天');
  const [tempSettlement, setTempSettlement] = useState<SettlementMethod>('日结');
  const [tempContent, setTempContent] = useState('');
  const [tempRequirements, setTempRequirements] = useState('18 - 55 岁，身体健康，带身份证原件登记，下班现场结算。');
  const [tempChatEnabled, setTempChatEnabled] = useState(true);
  const [tempContactName, setTempContactName] = useState('');
  const [tempContactPhone, setTempContactPhone] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanUploadMode, setScanUploadMode] = useState<'image' | 'video' | null>(null);
  const [publishedResult, setPublishedResult] = useState<{
    job: JobListing;
    findTab: FindTab;
  } | null>(null);

  const toggleBenefit = (benefit: string) => {
    setSelectedBenefits((prev) =>
      prev.includes(benefit)
        ? prev.filter((b) => b !== benefit)
        : [...prev, benefit]
    );
  };

  // 加载行政区树（用于外地城市省市级联选择）
  React.useEffect(() => {
    fetchRegionTree()
      .then((tree) => setRegionTree(tree ?? []))
      .catch(() => {
        // 行政区加载失败时保留自由文本输入
      });
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // 先本地预览
    const url = URL.createObjectURL(file);
    setMediaImage(url);
    if (!mediaCaption) {
      setMediaCaption(file.name.replace(/\.[^/.]+$/, ''));
    }
    // 上传到后端（场景1：招聘图片）
    setMediaUploading(true);
    try {
      const result = await uploadFile(file, 1);
      setMediaFileToken(result.fileToken);
      setMediaImage(result.fileUrl);
    } catch {
      setFormError('图片上传失败，请重试或改用文字发布');
    } finally {
      setMediaUploading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setMediaVideoUrl(url);
    if (!mediaCaption) {
      setMediaCaption(file.name.replace(/\.[^/.]+$/, ''));
    }
    // 上传到后端（场景2：招聘视频）
    setMediaUploading(true);
    try {
      const result = await uploadFile(file, 2);
      setMediaFileToken(result.fileToken);
      setMediaVideoUrl(result.fileUrl);
    } catch {
      setFormError('视频上传失败，请重试或改用文字发布');
    } finally {
      setMediaUploading(false);
    }
  };

  const handleQuickPublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim() || !jobContent.trim()) {
      setFormError('请填写岗位标题和工作内容');
      return;
    }
    if (!contactName.trim() || !/^1[3-9]\d{9}$/.test(contactPhone.trim())) {
      setFormError('请填写联系人姓名和有效的 11 位手机号码');
      return;
    }
    if (locationScope === 'other' && !otherCity.trim()) {
      setFormError('请填写外地城市名称');
      return;
    }

    const salaryRange = parseSalaryRange(salaryNum);
    const category = locationScope === 'linyi' ? 'local' : 'out_of_town';
    const req: AppJobSubmitRequest = {
      jobTitle: title.trim(),
      jobCategory: 1,
      regionType: locationScope === 'linyi' ? 1 : 2,
      publishType: PUBLISH_TYPE_TO_CODE[publishType],
      employerName: companyName.trim() || '临沂直招用工方',
      contactPerson: contactName.trim(),
      contactPhone: contactPhone.trim(),
      contactWechat: contactWechat.trim() || undefined,
      salaryMin: salaryRange.min,
      salaryMax: salaryRange.max,
      salaryUnit: SALARY_UNIT_TO_CODE[salaryUnit] ?? 1,
      settlementMethod: SETTLEMENT_TO_CODE[settlementMethod] ?? 3,
      workContent: jobContent.trim(),
      workTime: workingHours.trim(),
      requirements: requirements.trim() || '身体健康，踏实肯干',
      otherNotes: otherNotes.trim() || undefined,
      welfareCodes: selectedBenefits
        .map((b) => WELFARE_LABEL_TO_CODE[b] ?? 0)
        .filter((c) => c > 0),
      detailAddress:
        detailAddress.trim() ||
        (locationScope === 'linyi'
          ? `山东省临沂市${linyiDistrict}`
          : otherCity.trim()),
      provinceCode:
        locationScope === 'linyi'
          ? LINYI_PROVINCE_CODE
          : otherProvinceCode,
      cityCode:
        locationScope === 'linyi' ? LINYI_CITY_CODE : otherCityCode,
      districtCode:
        locationScope === 'linyi'
          ? LINYI_DISTRICT_CODES[linyiDistrict]
          : otherDistrictCode,
      mediaCaption:
        publishType !== 'text' ? mediaCaption.trim() || '工作现场环境展示' : undefined,
      mediaFileToken: publishType !== 'text' ? mediaFileToken : undefined,
    };

    setSubmitting(true);
    try {
      await submitJob(req);
      // 用本地构造的 JobListing 做即时展示
      const newJob: JobListing = {
        id: `job-${Date.now()}`,
        category,
        publishType,
        title: title.trim(),
        companyName: req.employerName,
        jobContent: req.workContent,
        workingHours: req.workTime,
        location: req.detailAddress ?? '',
        district: locationScope === 'linyi' ? linyiDistrict : otherCity.trim(),
        salary: `${salaryNum.trim()} ${salaryUnit}`,
        settlementMethod,
        requirements: req.requirements,
        otherNotes: req.otherNotes ?? '',
        benefits: selectedBenefits,
        onlineChatEnabled: true,
        contactName: req.contactPerson,
        contactPhone: req.contactPhone,
        contactWechat: req.contactWechat,
        mediaImage: publishType === 'image' ? mediaImage : undefined,
        mediaVideoUrl: publishType === 'video' ? mediaVideoUrl || undefined : undefined,
        mediaCaption: req.mediaCaption,
        postedAt: '等待审核',
      };
      onPublishJob(newJob);
      onPublishSuccess(category);
      setPublishedResult({ job: newJob, findTab: category });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '发布失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOverseasSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!overseasTitle.trim() || !overseasContent.trim()) {
      setFormError('请填写国外劳务岗位名称与工作内容');
      return;
    }
    if (
      !overseasContactName.trim() ||
      !/^1[3-9]\d{9}$/.test(overseasContactPhone.trim())
    ) {
      setFormError('请填写联系人姓名与有效的 11 位手机号码');
      return;
    }

    const salaryRange = parseSalaryRange(overseasSalary);
    const req: AppJobSubmitRequest = {
      jobTitle: overseasTitle.trim(),
      jobCategory: 2,
      publishType: 1,
      employerName: overseasCompany.trim() || '正规外派劳务合作机构',
      contactPerson: overseasContactName.trim(),
      contactPhone: overseasContactPhone.trim(),
      salaryMin: salaryRange.min,
      salaryMax: salaryRange.max,
      salaryUnit: 1,
      settlementMethod: SETTLEMENT_TO_CODE[overseasSettlement] ?? 3,
      workContent: overseasContent.trim(),
      workTime: '按目标国家法定工时及加班倍率执行',
      requirements: overseasRequirements.trim(),
      otherNotes: overseasNotes.trim() || undefined,
      welfareCodes: [2, 3, 7],
      countryName: overseasCountry,
      contractTerm: overseasContract,
      processingCycle: overseasCycle,
      detailAddress: `${overseasCountry}指定用工项目基地`,
    };

    setSubmitting(true);
    try {
      await submitJob(req);
      const newJob: JobListing = {
        id: `job-overseas-${Date.now()}`,
        category: 'overseas',
        publishType: 'text',
        title: overseasTitle.trim(),
        companyName: req.employerName,
        jobContent: overseasContent.trim(),
        workingHours: req.workTime,
        location: `${overseasCountry}指定用工项目基地`,
        district: overseasCountry,
        country: overseasCountry,
        contractTerm: overseasContract,
        processingCycle: overseasCycle,
        salary: `${overseasSalary.trim()} 元/月`,
        settlementMethod: overseasSettlement,
        requirements: overseasRequirements.trim(),
        otherNotes: overseasNotes.trim(),
        benefits: ['包住', '交社保', '按时发薪'],
        onlineChatEnabled: overseasChatEnabled,
        contactName: overseasContactName.trim(),
        contactPhone: overseasContactPhone.trim(),
        postedAt: '等待审核',
      };
      onPublishJob(newJob);
      onPublishSuccess('overseas');
      setPublishedResult({ job: newJob, findTab: 'overseas' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '发布失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTempSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!tempTitle.trim() || !tempContent.trim()) {
      setFormError('请填写临时工岗位名称与具体工作内容');
      return;
    }
    if (
      !tempContactName.trim() ||
      !/^1[3-9]\d{9}$/.test(tempContactPhone.trim())
    ) {
      setFormError('请填写带队联系人及有效的 11 位手机号码');
      return;
    }

    const wageRange = parseSalaryRange(tempWage);
    const req: AppJobSubmitRequest = {
      jobTitle: `【急招${tempHeadcount}人】${tempTitle.trim()}`,
      jobCategory: 3,
      regionType: 1, // 临时工为临沂本地
      publishType: 1,
      employerName: tempCompany.trim() || `临沂${tempDistrict}临时用工方`,
      contactPerson: tempContactName.trim(),
      contactPhone: tempContactPhone.trim(),
      salaryMin: wageRange.min,
      salaryMax: wageRange.max,
      salaryUnit: 2, // 临时工多为元/天
      settlementMethod: SETTLEMENT_TO_CODE[tempSettlement] ?? 1,
      workContent: tempContent.trim(),
      workTime: tempHours.trim(),
      requirements: tempRequirements.trim(),
      otherNotes: `${tempWorkDate}；严格按约定工价现结，请携带身份证原件报到。`,
      welfareCodes: [7],
      recruitCount: tempHeadcount,
      workDateText: tempWorkDate,
      detailAddress: tempLocation.trim() || `临沂市${tempDistrict}`,
      provinceCode: LINYI_PROVINCE_CODE,
      cityCode: LINYI_CITY_CODE,
      districtCode: LINYI_DISTRICT_CODES[tempDistrict],
    };

    setSubmitting(true);
    try {
      await submitJob(req);
      const newJob: JobListing = {
        id: `job-temp-${Date.now()}`,
        category: 'temporary',
        publishType: 'text',
        title: req.jobTitle,
        companyName: req.employerName,
        jobContent: req.workContent,
        workingHours: req.workTime,
        location: req.detailAddress ?? '',
        district: tempDistrict,
        salary: tempWage.trim(),
        settlementMethod: tempSettlement,
        requirements: req.requirements,
        otherNotes: req.otherNotes ?? '',
        benefits: ['按时发薪'],
        onlineChatEnabled: tempChatEnabled,
        contactName: req.contactPerson,
        contactPhone: req.contactPhone,
        headcount: tempHeadcount,
        workDate: tempWorkDate,
        postedAt: '等待审核',
      };
      onPublishJob(newJob);
      onPublishSuccess('temporary');
      setPublishedResult({ job: newJob, findTab: 'temporary' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '发布失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const activeTempJobs = jobs.filter((j) => j.category === 'temporary');
  const activeOverseasJobs = jobs.filter((j) => j.category === 'overseas');

  return (
    <div className="px-4 @[720px]:px-8 pt-3 @[720px]:pt-6 pb-8 @[720px]:pb-12 space-y-5 @[720px]:space-y-7">
      {/* 二级页面子导航：快捷发布招聘（默认临沂） / 国外劳务信息 / 临时工（默认临沂） */}
      <div className="bg-[#EFECE4] p-1 rounded-xl @[720px]:rounded-2xl grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => {
            onChangeTab('quick_local');
            setFormError(null);
          }}
          className={`min-h-[44px] @[720px]:min-h-[54px] px-2 py-2 rounded-lg @[720px]:rounded-xl text-xs @[720px]:text-base font-semibold transition-all whitespace-nowrap truncate ${
            activeTab === 'quick_local'
              ? 'bg-white text-[#1E40AF] shadow-sm'
              : 'text-stone-600 hover:text-zinc-900'
          }`}
        >
          快捷发布
        </button>
        <button
          type="button"
          onClick={() => {
            onChangeTab('overseas');
            setFormError(null);
          }}
          className={`min-h-[44px] @[720px]:min-h-[54px] px-2 py-2 rounded-lg @[720px]:rounded-xl text-xs @[720px]:text-base font-semibold transition-all whitespace-nowrap truncate ${
            activeTab === 'overseas'
              ? 'bg-white text-[#1E40AF] shadow-sm'
              : 'text-stone-600 hover:text-zinc-900'
          }`}
        >
          国外劳务信息
        </button>
        <button
          type="button"
          onClick={() => {
            onChangeTab('temporary');
            setFormError(null);
          }}
          className={`min-h-[44px] @[720px]:min-h-[54px] px-2 py-2 rounded-lg @[720px]:rounded-xl text-xs @[720px]:text-base font-semibold transition-all whitespace-nowrap truncate ${
            activeTab === 'temporary'
              ? 'bg-white text-[#C2410C] shadow-sm'
              : 'text-stone-600 hover:text-zinc-900'
          }`}
        >
          临时工
        </button>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs @[720px]:text-base text-red-700 font-medium"
        >
          {formError}
        </div>
      )}

      {/* TAB 1: 快捷发布招聘（默认临沂） */}
      {activeTab === 'quick_local' && (
        <form onSubmit={handleQuickPublishSubmit} className="space-y-5 @[720px]:space-y-6">
          {/* 1. 发布类型：文案 / 图片 / 视频 */}
          <div className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm @[720px]:text-lg font-bold text-zinc-900">
                1. 发布类型
              </label>
              <span className="text-xs @[720px]:text-sm text-stone-500">
                支持文案、图片或现场视频
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'text', label: '文案', icon: FileText },
                  { id: 'image', label: '图片', icon: ImageIcon },
                  { id: 'video', label: '视频', icon: Video },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = publishType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPublishType(item.id)}
                    className={`min-h-[48px] @[720px]:min-h-[58px] rounded-xl border flex items-center justify-center gap-2 text-xs @[720px]:text-base font-semibold transition-all ${
                      active
                        ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                        : 'bg-stone-50 text-zinc-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {publishType === 'text' && (
              <div className="pt-1">
                <div className="text-xs @[720px]:text-sm text-stone-500 mb-2">
                  快捷套用常用招工文案模板：
                </div>
                <div className="flex flex-wrap gap-2">
                  {COPY_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setTitle(tpl.title);
                        setJobContent(tpl.content);
                        setWorkingHours(tpl.hours);
                        setRequirements(tpl.requirements);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-sm font-medium text-zinc-800 transition-colors"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {publishType === 'image' && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-3 gap-2">
                  {SAMPLE_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => {
                        setMediaImage(img.url);
                        setMediaCaption(img.label);
                      }}
                      className={`rounded-xl overflow-hidden border-2 transition-all text-left ${
                        mediaImage === img.url
                          ? 'border-[#1E40AF]'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[4/3] object-cover"
                      />
                      <div className="text-[11px] @[720px]:text-xs font-medium text-zinc-700 px-1.5 py-1 bg-stone-50 truncate">
                        {img.label}
                      </div>
                    </button>
                  ))}
                </div>

                {/* 当前已选/已上传图片预览（当非预设缩略图时） */}
                {mediaImage && !SAMPLE_IMAGES.some((s) => s.url === mediaImage) && (
                  <div className="rounded-xl overflow-hidden border border-[#1E40AF]/40 bg-stone-50">
                    <img
                      src={mediaImage}
                      alt={mediaCaption || '已上传现场图片'}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-48 object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex items-center justify-center gap-2 min-h-[48px] @[720px]:min-h-[54px] px-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 cursor-pointer text-xs @[720px]:text-base font-medium text-zinc-700 transition-colors">
                    <Upload className="w-4 h-4 text-[#1E40AF] shrink-0" />
                    <span className="truncate">本地上传图片</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setScanUploadMode('image')}
                    className="flex items-center justify-center gap-2 min-h-[48px] @[720px]:min-h-[54px] px-3 rounded-xl border border-[#1E40AF]/30 bg-[#1E40AF]/5 hover:bg-[#1E40AF]/10 text-xs @[720px]:text-base font-semibold text-[#1E40AF] transition-colors"
                  >
                    <QrCode className="w-4 h-4 shrink-0" />
                    <span className="truncate">扫码上传图片</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={mediaCaption}
                  onChange={(e) => setMediaCaption(e.target.value)}
                  placeholder="图片说明（如：经开区2号厂房实拍）"
                  className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            )}

            {publishType === 'video' && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex items-center justify-center gap-2 min-h-[52px] @[720px]:min-h-[58px] px-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 cursor-pointer text-xs @[720px]:text-base font-medium text-zinc-700 transition-colors">
                    <Video className="w-4 h-4 text-[#1E40AF] shrink-0" />
                    <span className="truncate">本地上传视频</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setScanUploadMode('video')}
                    className="flex items-center justify-center gap-2 min-h-[52px] @[720px]:min-h-[58px] px-3 rounded-xl border border-[#1E40AF]/30 bg-[#1E40AF]/5 hover:bg-[#1E40AF]/10 text-xs @[720px]:text-base font-semibold text-[#1E40AF] transition-colors"
                  >
                    <QrCode className="w-4 h-4 shrink-0" />
                    <span className="truncate">扫码上传视频</span>
                  </button>
                </div>

                {mediaVideoUrl && (
                  <video
                    src={mediaVideoUrl}
                    controls
                    className="w-full rounded-xl max-h-56 bg-black"
                  />
                )}
                <input
                  type="text"
                  value={mediaCaption}
                  onChange={(e) => setMediaCaption(e.target.value)}
                  placeholder="视频简介（如：展示宿舍环境及车间生产线）"
                  className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            )}
          </div>

          {/* 2. 工作内容 & 3. 工作时间 */}
          <div className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                2. 工作内容
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="招聘岗位标题（如：兰山物流园招分拣员、叉车司机）"
                className="w-full h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
              />
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="用工单位 / 厂名 / 团队名称（选填）"
                className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
              />
              <textarea
                rows={3}
                value={jobContent}
                onChange={(e) => setJobContent(e.target.value)}
                placeholder="详细描述每天具体工作内容、作业流程或设备操作说明..."
                className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base leading-relaxed focus:outline-none focus:border-[#1E40AF]"
              />
            </div>

            <div className="pt-2 border-t border-stone-100 space-y-2.5">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                3. 工作时间
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  '08:00 - 18:00（长白班）',
                  '两班倒（月休4天）',
                  '08:30 - 17:30（周末双休）',
                  '弹性排班',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWorkingHours(preset)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs @[720px]:text-sm font-medium border transition-colors ${
                      workingHours === preset
                        ? 'bg-[#1E40AF]/10 border-[#1E40AF] text-[#1E40AF]'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                placeholder="上下班时间与休息安排"
                className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>

          {/* 4. 工作地点（默认临沂） & 5. 薪酬+结薪方式 */}
          <div className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm @[720px]:text-lg font-bold text-zinc-900">
                  4. 工作地点（默认临沂）
                </label>
                <div className="flex bg-stone-100 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setLocationScope('linyi')}
                    className={`px-3 py-1 rounded-md text-xs @[720px]:text-sm font-semibold transition-colors ${
                      locationScope === 'linyi'
                        ? 'bg-white text-[#1E40AF] shadow-xs'
                        : 'text-stone-600'
                    }`}
                  >
                    临沂本地
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocationScope('other')}
                    className={`px-3 py-1 rounded-md text-xs @[720px]:text-sm font-semibold transition-colors ${
                      locationScope === 'other'
                        ? 'bg-white text-[#1E40AF] shadow-xs'
                        : 'text-stone-600'
                    }`}
                  >
                    外地城市
                  </button>
                </div>
              </div>

              {locationScope === 'linyi' ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {LINYI_DISTRICTS.slice(0, 8).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setLinyiDistrict(d);
                        setDetailAddress(`山东省临沂市${d}`);
                      }}
                      className={`min-h-[40px] rounded-lg text-xs @[720px]:text-sm font-medium border transition-colors ${
                        linyiDistrict === d
                          ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {regionTree.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={selectedProvince}
                        onChange={(e) => {
                          const name = e.target.value;
                          setSelectedProvince(name);
                          setSelectedCity('');
                          setOtherCity(name);
                          const prov = regionTree.find((p) => p.name === name);
                          setOtherProvinceCode(prov?.code);
                          setOtherCityCode(undefined);
                          setOtherDistrictCode(undefined);
                        }}
                        className="h-11 @[720px]:h-13 px-2 rounded-xl border border-stone-200 bg-white text-xs @[720px]:text-base text-zinc-800 focus:outline-none focus:border-[#1E40AF]"
                      >
                        <option value="">选择省份</option>
                        {regionTree.map((p) => (
                          <option key={p.code} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={selectedCity}
                        disabled={!selectedProvince}
                        onChange={(e) => {
                          const name = e.target.value;
                          setSelectedCity(name);
                          setOtherCity(`${selectedProvince} · ${name}`);
                          const city = regionTree
                            .find((p) => p.name === selectedProvince)
                            ?.children?.find((c) => c.name === name);
                          setOtherCityCode(city?.code);
                          setOtherDistrictCode(undefined);
                        }}
                        className="h-11 @[720px]:h-13 px-2 rounded-xl border border-stone-200 bg-white text-xs @[720px]:text-base text-zinc-800 disabled:bg-stone-50 focus:outline-none focus:border-[#1E40AF]"
                      >
                        <option value="">选择城市</option>
                        {(regionTree
                          .find((p) => p.name === selectedProvince)
                          ?.children ?? []
                        ).map((c) => (
                          <option key={c.code} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={otherDistrictCode ? String(otherDistrictCode) : ''}
                        disabled={!selectedCity}
                        onChange={(e) => {
                          const code = Number(e.target.value);
                          setOtherDistrictCode(code);
                          const district = regionTree
                            .find((p) => p.name === selectedProvince)
                            ?.children?.find((c) => c.name === selectedCity)
                            ?.children?.find((d) => d.code === code);
                          if (district) {
                            setOtherCity(
                              `${selectedProvince} · ${selectedCity} · ${district.name}`
                            );
                          }
                        }}
                        className="h-11 @[720px]:h-13 px-2 rounded-xl border border-stone-200 bg-white text-xs @[720px]:text-base text-zinc-800 disabled:bg-stone-50 focus:outline-none focus:border-[#1E40AF]"
                      >
                        <option value="">选择区县</option>
                        {(regionTree
                          .find((p) => p.name === selectedProvince)
                          ?.children?.find((c) => c.name === selectedCity)
                          ?.children ?? []
                        ).map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <input
                    type="text"
                    value={otherCity}
                    onChange={(e) => setOtherCity(e.target.value)}
                    placeholder="填写外地工作省市（如：青岛 · 黄岛区、江苏 · 苏州）"
                    className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
              )}

              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={detailAddress}
                  onChange={(e) => setDetailAddress(e.target.value)}
                  placeholder="详细工业园、街道门牌或导航定位点"
                  className="w-full h-11 @[720px]:h-13 pl-10 pr-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 space-y-3">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                5. 薪酬 + 结薪方式
              </label>

              <div className="grid grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={salaryNum}
                  onChange={(e) => setSalaryNum(e.target.value)}
                  placeholder="金额或范围（如 6500 - 8000）"
                  className="col-span-7 h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base font-semibold tabular-nums focus:outline-none focus:border-[#1E40AF]"
                />
                <select
                  value={salaryUnit}
                  onChange={(e) =>
                    setSalaryUnit(
                      e.target.value as '元/月' | '元/天' | '元/小时' | '计件'
                    )
                  }
                  className="col-span-5 h-12 @[720px]:h-14 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs @[720px]:text-base font-medium focus:outline-none focus:border-[#1E40AF]"
                >
                  <option value="元/月">元/月</option>
                  <option value="元/天">元/天</option>
                  <option value="元/小时">元/小时</option>
                  <option value="计件">计件</option>
                </select>
              </div>

              <div>
                <div className="text-xs @[720px]:text-sm text-stone-500 mb-2">
                  结薪方式：
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {SETTLEMENT_OPTIONS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSettlementMethod(method)}
                      className={`min-h-[42px] rounded-xl text-xs @[720px]:text-sm font-semibold border transition-colors ${
                        settlementMethod === method
                          ? 'bg-[#C2410C] text-white border-[#C2410C]'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 6. 任职要求 & 7. 其他说明 */}
          <div className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                6. 任职要求
              </label>
              <textarea
                rows={2}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="年龄要求、相关证件（如叉车证/焊工证）、经验说明..."
                className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base leading-relaxed focus:outline-none focus:border-[#1E40AF]"
              />
            </div>

            <div className="pt-2 border-t border-stone-100 space-y-3">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                7. 其他说明与福利保障
              </label>
              <div className="grid grid-cols-4 gap-2">
                {BENEFIT_OPTIONS.map((b) => {
                  const selected = selectedBenefits.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => toggleBenefit(b)}
                      className={`min-h-[40px] rounded-lg text-xs @[720px]:text-sm font-medium border transition-colors ${
                        selected
                          ? 'bg-[#1E40AF]/10 border-[#1E40AF] text-[#1E40AF]'
                          : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {b}
                    </button>
                  );
                })}
              </div>
              <textarea
                rows={2}
                value={otherNotes}
                onChange={(e) => setOtherNotes(e.target.value)}
                placeholder="补充说明：发薪日期、食宿条件、面试报到路线等..."
                className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base leading-relaxed focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>

          {/* 8. 联系方式 */}
          <div className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4">
            <div className="space-y-3">
              <label className="block text-sm @[720px]:text-lg font-bold text-zinc-900">
                8. 联系方式
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="联系人（如：张厂长）"
                  className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="11位手机号码"
                  className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base tabular-nums focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <input
                type="text"
                value={contactWechat}
                onChange={(e) => setContactWechat(e.target.value)}
                placeholder="微信号（选填，便于加微信发位置）"
                className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
              />
              <label className="flex items-center gap-2.5 text-xs @[720px]:text-sm text-stone-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={hidePhonePartial}
                  onChange={(e) => setHidePhonePartial(e.target.checked)}
                  className="w-4 h-4 accent-[#1E40AF]"
                />
                <span>展示时自动隐藏手机号中间4位（如 139****8412），保障隐私安全</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-13 @[720px]:h-16 rounded-2xl bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#1E40AF]/60 text-white font-bold text-sm @[720px]:text-xl shadow-sm active:scale-[0.99] transition-all"
          >
            {submitting ? '发布中...' : '立即发布招聘信息'}
          </button>
        </form>
      )}

      {/* TAB 2: 国外劳务信息 */}
      {activeTab === 'overseas' && (
        <div className="space-y-6">
          <form
            onSubmit={handleOverseasSubmit}
            className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
              <Globe className="w-5 h-5 text-[#1E40AF]" />
              <div>
                <h3 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
                  发布国外劳务信息
                </h3>
                <p className="text-xs @[720px]:text-sm text-stone-500">
                  请注明务工国家、合同年限、签证与备案单位信息
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs @[720px]:text-sm font-semibold text-zinc-700">
                目标国家/地区
              </div>
              <div className="flex flex-wrap gap-2">
                {['新加坡', '日本', '德国', '阿联酋', '韩国', '其他国家'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setOverseasCountry(c)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs @[720px]:text-sm font-semibold border transition-colors ${
                      overseasCountry === c
                        ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={overseasTitle}
              onChange={(e) => setOverseasTitle(e.target.value)}
              placeholder="招工岗位名称（如：新加坡CNC数控技工、日本焊工）"
              className="w-full h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />

            <input
              type="text"
              value={overseasCompany}
              onChange={(e) => setOverseasCompany(e.target.value)}
              placeholder="外派备案单位名称（如：XX国际经济技术合作公司）"
              className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />

            <textarea
              rows={3}
              value={overseasContent}
              onChange={(e) => setOverseasContent(e.target.value)}
              placeholder="工作内容、工种要求与境外生活食宿安排..."
              className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-xs @[720px]:text-sm text-stone-500 mb-1">
                  合同期限
                </div>
                <input
                  type="text"
                  value={overseasContract}
                  onChange={(e) => setOverseasContract(e.target.value)}
                  className="w-full h-11 @[720px]:h-13 px-3 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <div className="text-xs @[720px]:text-sm text-stone-500 mb-1">
                  出境办理周期
                </div>
                <input
                  type="text"
                  value={overseasCycle}
                  onChange={(e) => setOverseasCycle(e.target.value)}
                  className="w-full h-11 @[720px]:h-13 px-3 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              <input
                type="text"
                value={overseasSalary}
                onChange={(e) => setOverseasSalary(e.target.value)}
                placeholder="综合月薪（元/月）"
                className="col-span-7 h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base font-semibold tabular-nums focus:outline-none focus:border-[#1E40AF]"
              />
              <select
                value={overseasSettlement}
                onChange={(e) =>
                  setOverseasSettlement(e.target.value as SettlementMethod)
                }
                className="col-span-5 h-12 @[720px]:h-14 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs @[720px]:text-base font-medium focus:outline-none focus:border-[#1E40AF]"
              >
                {SETTLEMENT_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              value={overseasRequirements}
              onChange={(e) => setOverseasRequirements(e.target.value)}
              placeholder="语言、年龄、技能证书与体检要求"
              className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />

            <textarea
              rows={2}
              value={overseasNotes}
              onChange={(e) => setOverseasNotes(e.target.value)}
              placeholder="其他说明（如保险、退保、休假政策等）"
              className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />

            <div className="flex items-center justify-between py-2 border-t border-stone-100">
              <span className="text-xs @[720px]:text-base font-semibold text-zinc-900">
                开启在线沟通咨询
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={overseasChatEnabled}
                onClick={() => setOverseasChatEnabled((v) => !v)}
                className={`w-13 h-7 rounded-full transition-colors p-0.5 ${
                  overseasChatEnabled ? 'bg-[#1E40AF]' : 'bg-stone-300'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    overseasChatEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={overseasContactName}
                onChange={(e) => setOverseasContactName(e.target.value)}
                placeholder="国际部顾问姓名"
                className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
              />
              <input
                type="tel"
                value={overseasContactPhone}
                onChange={(e) => setOverseasContactPhone(e.target.value)}
                placeholder="11位联系电话"
                className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base tabular-nums focus:outline-none focus:border-[#1E40AF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-13 @[720px]:h-16 rounded-2xl bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#1E40AF]/60 text-white font-bold text-sm @[720px]:text-xl transition-all"
            >
              {submitting ? '发布中...' : '发布国外劳务信息'}
            </button>
          </form>

          {/* 已发布国外劳务列表预览 */}
          <div className="space-y-3">
            <h4 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
              当前在招国外劳务项目 ({activeOverseasJobs.length})
            </h4>
            <div className="rounded-2xl bg-white border border-stone-200 divide-y divide-stone-100">
              {activeOverseasJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => onViewPublishedJob(job, 'overseas')}
                  className="w-full text-left px-4 py-3.5 @[720px]:px-6 @[720px]:py-4 hover:bg-stone-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm @[720px]:text-base font-semibold text-zinc-900 line-clamp-1">
                      {job.title}
                    </div>
                    <span className="text-xs @[720px]:text-base font-bold text-[#C2410C] tabular-nums shrink-0">
                      {job.salary}
                    </span>
                  </div>
                  <div className="text-xs @[720px]:text-sm text-stone-500 mt-1">
                    {job.country || job.district} · {job.contractTerm || '正规劳务'} · {job.processingCycle || '手续代办'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 临时工（默认临沂） */}
      {activeTab === 'temporary' && (
        <div className="space-y-6">
          <form
            onSubmit={handleTempSubmit}
            className="rounded-2xl bg-white border border-stone-200 p-4 @[720px]:p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-[#C2410C]" />
                <div>
                  <h3 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
                    临沂临时工急招快速发布
                  </h3>
                  <p className="text-xs @[720px]:text-sm text-stone-500">
                    默认定位临沂各区县零工集散地，支持日结 / 完工现结
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {['物流临时装卸', '电商贴标打包', '商超理货', '搬运杂工', '车间日结工'].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTempTitle(preset)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-sm font-medium text-zinc-800 transition-colors"
                  >
                    {preset}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              <input
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                placeholder="临时工工种（如：兰田物流装卸工）"
                className="col-span-8 h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
              />
              <div className="col-span-4 relative">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={tempHeadcount}
                  onChange={(e) => setTempHeadcount(Number(e.target.value) || 1)}
                  className="w-full h-12 @[720px]:h-14 pl-3 pr-8 rounded-xl border border-stone-200 text-sm @[720px]:text-base font-semibold tabular-nums focus:outline-none focus:border-[#C2410C]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-500">
                  人
                </span>
              </div>
            </div>

            <input
              type="text"
              value={tempCompany}
              onChange={(e) => setTempCompany(e.target.value)}
              placeholder="用工方 / 档口 / 物流点名称（选填）"
              className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
            />

            <textarea
              rows={2}
              value={tempContent}
              onChange={(e) => setTempContent(e.target.value)}
              placeholder="工作内容描述（如：小件包裹装车，单件10公斤以内，提供矿泉水）"
              className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
            />

            <div className="space-y-2">
              <div className="text-xs @[720px]:text-sm font-semibold text-zinc-700">
                工作区域（默认临沂）
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {LINYI_DISTRICTS.slice(0, 8).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setTempDistrict(d);
                      setTempLocation(`临沂市${d}零工集合点`);
                    }}
                    className={`min-h-[40px] rounded-lg text-xs @[720px]:text-sm font-medium border transition-colors ${
                      tempDistrict === d
                        ? 'bg-[#C2410C] text-white border-[#C2410C]'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={tempLocation}
                onChange={(e) => setTempLocation(e.target.value)}
                placeholder="集合地点 / 具体厂区门牌"
                className="w-full h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={tempWorkDate}
                onChange={(e) => setTempWorkDate(e.target.value)}
                placeholder="用工日期（如：今日即刻）"
                className="h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
              />
              <input
                type="text"
                value={tempHours}
                onChange={(e) => setTempHours(e.target.value)}
                placeholder="工作时段"
                className="h-11 @[720px]:h-13 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
              />
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              <input
                type="text"
                value={tempWage}
                onChange={(e) => setTempWage(e.target.value)}
                placeholder="工价（如 220 元/天）"
                className="col-span-7 h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-sm @[720px]:text-base font-bold text-[#C2410C] tabular-nums focus:outline-none focus:border-[#C2410C]"
              />
              <select
                value={tempSettlement}
                onChange={(e) =>
                  setTempSettlement(e.target.value as SettlementMethod)
                }
                className="col-span-5 h-12 @[720px]:h-14 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs @[720px]:text-base font-medium focus:outline-none focus:border-[#C2410C]"
              >
                <option value="日结">日结</option>
                <option value="完工结">完工结</option>
                <option value="周结">周结</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={tempRequirements}
              onChange={(e) => setTempRequirements(e.target.value)}
              placeholder="人员要求及携带证件说明"
              className="w-full p-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
            />

            <div className="flex items-center justify-between py-2 border-t border-stone-100">
              <span className="text-xs @[720px]:text-base font-semibold text-zinc-900">
                开启在线沟通报名
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={tempChatEnabled}
                onClick={() => setTempChatEnabled((v) => !v)}
                className={`w-13 h-7 rounded-full transition-colors p-0.5 ${
                  tempChatEnabled ? 'bg-[#C2410C]' : 'bg-stone-300'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    tempChatEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={tempContactName}
                onChange={(e) => setTempContactName(e.target.value)}
                placeholder="带队联系人（如：陈班长）"
                className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base focus:outline-none focus:border-[#C2410C]"
              />
              <input
                type="tel"
                value={tempContactPhone}
                onChange={(e) => setTempContactPhone(e.target.value)}
                placeholder="11位联系电话"
                className="h-12 @[720px]:h-14 px-3.5 rounded-xl border border-stone-200 text-xs @[720px]:text-base tabular-nums focus:outline-none focus:border-[#C2410C]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-13 @[720px]:h-16 rounded-2xl bg-[#C2410C] hover:bg-[#9A3412] disabled:bg-[#C2410C]/60 text-white font-bold text-sm @[720px]:text-xl transition-all"
            >
              {submitting ? '发布中...' : '立即发布临沂临时工'}
            </button>
          </form>

          {/* 当前临沂临时工池 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm @[720px]:text-lg font-bold text-zinc-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#C2410C]" />
                <span>当前临沂临时工招工池 ({activeTempJobs.length})</span>
              </h4>
            </div>
            <div className="rounded-2xl bg-white border border-stone-200 divide-y divide-stone-100">
              {activeTempJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => onViewPublishedJob(job, 'temporary')}
                  className="w-full text-left px-4 py-3.5 @[720px]:px-6 @[720px]:py-4 hover:bg-stone-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm @[720px]:text-base font-semibold text-zinc-900 line-clamp-1">
                      {job.title}
                    </div>
                    <span className="text-xs @[720px]:text-base font-bold text-[#C2410C] tabular-nums shrink-0">
                      {job.salary}
                    </span>
                  </div>
                  <div className="text-xs @[720px]:text-sm text-stone-500 mt-1">
                    临沂 · {job.district} · {job.settlementMethod} ·{' '}
                    {job.workDate || '当日上岗'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 发布成功弹窗 */}
      {publishedResult && (
        <div
          className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-xl text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-zinc-900">招工信息发布成功</h3>
              <p className="text-sm text-stone-600 mt-1 line-clamp-2">
                “{publishedResult.job.title}” 已同步上线至求职大厅，求职者可直接联系您。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const res = publishedResult;
                  setPublishedResult(null);
                  onViewPublishedJob(res.job, res.findTab);
                }}
                className="h-12 rounded-xl bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] transition-colors"
              >
                查看发布效果
              </button>
              <button
                type="button"
                onClick={() => {
                  setPublishedResult(null);
                  setTitle('');
                  setJobContent('');
                  setOverseasTitle('');
                  setOverseasContent('');
                  setTempTitle('');
                  setTempContent('');
                }}
                className="h-12 rounded-xl bg-stone-100 text-zinc-800 text-sm font-semibold hover:bg-stone-200 transition-colors"
              >
                继续发布
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 扫码上传弹窗 */}
      <ScanUploadModal
        mode={scanUploadMode}
        onClose={() => setScanUploadMode(null)}
        onSyncImage={(url, caption) => {
          setMediaImage(url);
          setMediaCaption(caption);
        }}
        onSyncVideo={(url, caption) => {
          setMediaVideoUrl(url);
          setMediaCaption(caption);
        }}
      />
    </div>
  );
};
