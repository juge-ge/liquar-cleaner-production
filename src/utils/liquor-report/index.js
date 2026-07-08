/**
 * 白酒行业 - 清洁生产审核报告 Word 生成器
 * ----------------------------------------------------
 * 排版规范（《清洁生产审核报告（模板）》）：
 *   ① 正文           仿宋_GB2312 / Times New Roman，小四号（12pt），1.5 倍行距，
 *                    段前 0.5 行，带序号标题加粗。
 *   ② 一级标题       加粗黑体，小二号（18pt），居中。
 *   ③ 二级标题       加粗仿宋_GB2312，小三号（15pt）。
 *   ④ 三级标题       加粗仿宋_GB2312，四号（14pt）。
 *   ⑤ 图表内文字      五号（10.5pt）宋体。
 *   ⑥ 图表标题        加粗仿宋_GB2312，小四号（12pt）。
 *   ⑦ 封面/扉页统一格式；封皮书脊（占位说明：印刷时由排版人员处理）。
 *
 * 依赖：docx@^9、file-saver@^2
 * 入口：generateLiquorReport(data, options?) → Promise<Blob>
 *      buildReportFileName(enterprise) → string
 *      mockReportData(enterprise) → data
 */

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  HeadingLevel,
  PageBreak,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  LineRuleType,
  VerticalAlign,
  ShadingType,
  PageOrientation,
  TabStopType,
  TabStopPosition,
} from 'docx'

/* ============================================================
 *  常量：字体 / 字号
 * ============================================================ */

// docx 的 size 单位是「half-point」，pt × 2
const SIZE = {
  XIAO_ER:  36, // 小二 18pt   一级标题
  XIAO_SAN: 30, // 小三 15pt   二级标题
  SI:       28, // 四号 14pt   三级标题
  XIAO_SI:  24, // 小四 12pt   正文
  WU:       21, // 五号 10.5pt 图表内文字
  XIAO_WU:  18, // 小五 9pt    页脚等
  CHU:      42, // 初号 21pt 用作封面主标题
  YI:       32, // 一号 16pt
}

// rFonts：中文走 eastAsia，西文走 ascii / hAnsi。统一构造工具
function font(zh = '仿宋_GB2312', en = 'Times New Roman') {
  return { ascii: en, hAnsi: en, cs: en, eastAsia: zh }
}

const FONT = {
  BODY:    font('仿宋_GB2312', 'Times New Roman'),
  HEI:     font('黑体',         'Times New Roman'),
  SONG:    font('宋体',         'Times New Roman'),
  FANGSON: font('仿宋_GB2312',  'Times New Roman'),
}

/* ============================================================
 *  Run / Paragraph 构造工具
 * ============================================================ */

/**
 * 构造一个 TextRun
 * @param {string} text
 * @param {object} opts { size, bold, font (rFonts), color, italics }
 */
function _run(text, opts = {}) {
  const {
    size = SIZE.XIAO_SI,
    bold = false,
    font: rFonts = FONT.BODY,
    color,
    italics = false,
    break: br = 0,
  } = opts
  return new TextRun({
    text: text ?? '',
    bold,
    italics,
    size,
    color,
    font: rFonts,
    break: br || undefined,
  })
}

/**
 * 通用正文段落（自动套小四仿宋 + 1.5 倍 + 段前 0.5 行 + 首行缩进 2 字符）
 */
function bodyPara(text, runOpts = {}) {
  return new Paragraph({
    children: [_run(text, runOpts)],
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, lineRule: LineRuleType.AUTO, before: 120 },
    indent: { firstLine: 480 }, // 小四号字一汉字 ≈ 240 twip，首行缩进 2 字
  })
}

/** 多个 Run 拼装成正文段（用于段内混排加粗等） */
function bodyParaRuns(runs, { center = false, noIndent = false } = {}) {
  return new Paragraph({
    children: runs,
    alignment: center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
    spacing: { line: 360, lineRule: LineRuleType.AUTO, before: 120 },
    indent: noIndent || center ? undefined : { firstLine: 480 },
  })
}

/** 一级标题（加粗黑体 小二 居中） */
function h1(text) {
  return new Paragraph({
    children: [_run(text, { size: SIZE.XIAO_ER, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 240, line: 360, lineRule: LineRuleType.AUTO },
    pageBreakBefore: false,
  })
}

/** 二级标题（加粗仿宋 小三 左对齐） */
function h2(text) {
  return new Paragraph({
    children: [_run(text, { size: SIZE.XIAO_SAN, bold: true, font: FONT.FANGSON })],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120, line: 360, lineRule: LineRuleType.AUTO },
  })
}

/** 三级标题（加粗仿宋 四号 左对齐） */
function h3(text) {
  return new Paragraph({
    children: [_run(text, { size: SIZE.SI, bold: true, font: FONT.FANGSON })],
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80, line: 360, lineRule: LineRuleType.AUTO },
  })
}

/** 图表标题（加粗仿宋 小四 居中） */
function captionPara(text) {
  return new Paragraph({
    children: [_run(text, { size: SIZE.XIAO_SI, bold: true, font: FONT.FANGSON })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 80, line: 320, lineRule: LineRuleType.AUTO },
  })
}

/** 整页强制分页 */
function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] })
}

/** 空段（用于布局） */
function blank(lines = 1) {
  const ps = []
  for (let i = 0; i < lines; i++) {
    ps.push(new Paragraph({ children: [_run('')] }))
  }
  return ps
}

/* ============================================================
 *  表格工具
 * ============================================================ */

function singleBorder() {
  return {
    top:    { style: BorderStyle.SINGLE, size: 6, color: '000000' },
    bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
    left:   { style: BorderStyle.SINGLE, size: 6, color: '000000' },
    right:  { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  }
}

function cellPara(text, { bold = false, center = true, size = SIZE.WU } = {}) {
  return new Paragraph({
    children: [_run(text, { bold, size, font: FONT.SONG })],
    alignment: center ? AlignmentType.CENTER : AlignmentType.LEFT,
    spacing: { line: 280, lineRule: LineRuleType.AUTO, before: 40, after: 40 },
  })
}

/**
 * 构造表格：第一行为表头（灰底加粗），其余为数据
 * @param {string[]} headers
 * @param {Array<Array<string>>} rows
 * @param {number[]?} widths  各列宽度（占比，总和 100）
 */
function buildTable(headers, rows, widths) {
  const n = headers.length
  const colWidths = widths && widths.length === n
    ? widths
    : new Array(n).fill(Math.floor(100 / n))

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      width: { size: colWidths[i], type: WidthType.PERCENTAGE },
      verticalAlign: VerticalAlign.CENTER,
      shading: { type: ShadingType.CLEAR, fill: 'E7EAF1', color: 'auto' },
      children: [cellPara(h, { bold: true })],
    })),
  })

  const dataRows = rows.map((row) => new TableRow({
    children: row.map((cell, i) => new TableCell({
      width: { size: colWidths[i], type: WidthType.PERCENTAGE },
      verticalAlign: VerticalAlign.CENTER,
      children: [cellPara(String(cell ?? ''), { center: i !== 0 || row.length <= 3 })],
    })),
  }))

  return new Table({
    rows: [headerRow, ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: singleBorder(),
  })
}

/* ============================================================
 *  封面 / 扉页
 * ============================================================ */

function buildCover(data) {
  const ent = data.enterprise
  const blocks = []

  blocks.push(...blank(4))
  blocks.push(new Paragraph({
    children: [_run('清洁生产审核报告', { size: SIZE.CHU, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    spacing: { line: 480, lineRule: LineRuleType.AUTO },
  }))
  blocks.push(new Paragraph({
    children: [_run(`（${data.reportStage || '送审稿'}）`, { size: SIZE.YI, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, line: 480, lineRule: LineRuleType.AUTO },
  }))

  blocks.push(...blank(8))

  // 中部企业名（大号黑体）
  blocks.push(new Paragraph({
    children: [_run(ent.enterpriseName || '——', { size: SIZE.XIAO_ER, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 480, line: 480, lineRule: LineRuleType.AUTO },
  }))

  blocks.push(...blank(2))

  // 报告编号 / 编制单位 / 日期 三行
  const labelStyle = { size: SIZE.XIAO_SI, font: FONT.FANGSON }
  const valueStyle = { size: SIZE.XIAO_SI, font: FONT.FANGSON, bold: true }
  const tabbed = (label, value) => bodyParaRuns([
    _run(label, labelStyle),
    _run(value || '——', valueStyle),
  ], { center: true })

  blocks.push(tabbed('报告编号：', data.reportNo))
  blocks.push(tabbed('编制单位：', data.techProvider))
  blocks.push(tabbed('编制日期：', data.reportDate))

  blocks.push(...blank(4))

  // 书脊占位说明（实际书脊由印刷排版处理，此处仅在 Word 内作为提示）
  blocks.push(new Paragraph({
    children: [_run(
      `※ 书脊文字（印刷使用）：上「${ent.enterpriseName || '——'}清洁生产审核报告（${data.reportStage || '送审稿'}）」 / 下「${data.techProvider || '——'}」`,
      { size: SIZE.XIAO_WU, italics: true, font: FONT.SONG, color: '888888' },
    )],
    alignment: AlignmentType.CENTER,
  }))

  blocks.push(pageBreak())
  return blocks
}

function buildInsideTitle(data) {
  const ent = data.enterprise
  const blocks = []
  blocks.push(...blank(2))
  blocks.push(new Paragraph({
    children: [_run('清洁生产审核报告', { size: SIZE.XIAO_ER, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    spacing: { line: 480, lineRule: LineRuleType.AUTO },
  }))
  blocks.push(new Paragraph({
    children: [_run(`（${data.reportStage || '送审稿'}）`, { size: SIZE.XIAO_SAN, bold: true, font: FONT.HEI })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 120 },
  }))

  blocks.push(...blank(2))

  // 信息表（无边框两列）
  const rows = [
    ['报告编号',     data.reportNo],
    ['企业名称',     ent.enterpriseName],
    ['统一社会信用代码', ent.creditCode],
    ['所在地区',     `${ent.city || ''} ${ent.county || ''}`.trim()],
    ['行业类别',     ent.industryLabel],
    ['企业性质',     ent.natureLabel],
    ['法定代表人',   ent.legalPerson],
    ['主要产品',     ent.mainProducts],
    ['企业地址',     ent.address],
    ['技术服务单位', data.techProvider],
    ['项目负责人',   data.projectLeader],
    ['编制日期',     data.reportDate],
  ]
  blocks.push(new Table({
    rows: rows.map(([k, v]) => new TableRow({
      children: [
        new TableCell({
          width: { size: 30, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({
            children: [_run(k, { size: SIZE.XIAO_SI, bold: true, font: FONT.FANGSON })],
            alignment: AlignmentType.LEFT,
            spacing: { line: 360, lineRule: LineRuleType.AUTO },
          })],
        }),
        new TableCell({
          width: { size: 70, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({
            children: [_run(v || '——', { size: SIZE.XIAO_SI, font: FONT.FANGSON })],
            alignment: AlignmentType.LEFT,
            spacing: { line: 360, lineRule: LineRuleType.AUTO },
          })],
        }),
      ],
    })),
    width: { size: 92, type: WidthType.PERCENTAGE },
    borders: singleBorder(),
  }))

  blocks.push(pageBreak())
  return blocks
}

/* ============================================================
 *  各章节
 * ============================================================ */

function buildCh1Enterprise(data) {
  const ent = data.enterprise
  const out = []
  out.push(h1('一、企业基本情况'))

  out.push(h2('1.1 企业概况'))
  out.push(bodyPara(
    `${ent.enterpriseName}（统一社会信用代码：${ent.creditCode || '——'}），坐落于${ent.city || '——'}${ent.county || ''}，系${ent.natureLabel || '——'}。法定代表人${ent.legalPerson || '——'}，主要从事${ent.industryLabel || '白酒'}的生产与销售，主营产品包括${ent.mainProducts || '——'}。企业地址：${ent.address || '——'}。`,
  ))
  out.push(bodyPara(
    `企业现有员工约 ${data.staffCount || 280} 人，占地面积约 ${data.plantArea || 86} 亩，建筑面积约 ${data.buildingArea || 42} 千平方米，已通过 ISO 9001、ISO 14001、ISO 45001 三体系认证，并取得食品生产许可证、排污许可证等资质。`,
  ))

  out.push(h2('1.2 主要生产工艺'))
  out.push(bodyPara(
    `企业采用传统固态发酵工艺：原料粉碎 → 润粮 → 蒸粮 → 摊凉 → 配醅 → 入窖发酵 → 出窖蒸馏 → 摘酒 → 分级储存 → 勾兑调味 → 包装出厂。整体工艺已较为成熟，但在能耗、水耗、原辅料综合利用等方面仍有挖潜空间。`,
  ))

  out.push(h2('1.3 产品与产量'))
  out.push(captionPara('表 1-1  近三年主要产品产量及销售情况'))
  out.push(buildTable(
    ['年度', '主导产品', '产量(吨)', '销售收入(万元)', '出厂均价(元/吨)'],
    data.productHistory || [
      ['2023', '高度浓香型白酒', '4,860', '38,200', '78,600'],
      ['2024', '高度浓香型白酒', '5,120', '43,700', '85,400'],
      ['2025', '高度浓香型白酒', '5,360', '48,900', '91,200'],
    ],
    [12, 28, 18, 22, 20],
  ))

  out.push(pageBreak())
  return out
}

function buildCh2Organization(data) {
  const out = []
  out.push(h1('二、审核工作组织与宣贯'))

  out.push(h2('2.1 审核组织机构'))
  out.push(bodyPara(
    `${data.enterprise.enterpriseName}成立清洁生产审核领导小组，由总经理担任组长，分管副总担任副组长，安全环保部、生产部、设备部、技术部、供销部等部门负责人为成员。下设审核工作小组，由${data.techProvider || '——'}派出 ${data.consultantCount || 4} 名专业咨询师协助完成全过程技术工作。`,
  ))

  out.push(h2('2.2 审核工作计划'))
  out.push(captionPara('表 2-1  清洁生产审核阶段时间表'))
  out.push(buildTable(
    ['阶段', '主要工作', '计划完成时间', '责任部门'],
    data.workPlan || [
      ['筹划与组织', '成立小组、宣贯培训',           '2025-08', '安全环保部'],
      ['预审核',     '现状调研、绩效对标',           '2025-09', '审核工作组'],
      ['审核',       '物料平衡、原因分析、目标设置', '2025-10', '审核工作组'],
      ['方案产生与筛选', '无低费方案、中高费方案',  '2025-11', '技术部'],
      ['方案实施',   '中高费方案实施与验收',         '2026-01', '生产/设备部'],
      ['持续清洁生产', '管理制度、总结评估',         '2026-02', '安全环保部'],
    ],
    [16, 38, 22, 24],
  ))

  out.push(h2('2.3 培训与宣贯'))
  out.push(bodyPara(
    `在审核启动阶段，企业先后组织了 ${data.trainingCount || 6} 次全员培训与专项研讨，参训累计 ${data.trainingPersonTimes || 320} 人次。培训内容涵盖：清洁生产相关法律法规、白酒行业清洁生产评价指标体系（T/CAEPI 92-2024）、物料平衡分析方法、无低费方案识别等。`,
  ))

  out.push(pageBreak())
  return out
}

function buildCh3Survey(data) {
  const out = []
  out.push(h1('三、现状调研与水平对标'))

  out.push(h2('3.1 能耗与水耗现状'))
  out.push(bodyPara(
    `企业 2025 年度综合能耗约为 ${data.energyUseTotal || '6,820'} tce，单位产品综合能耗约 ${data.energyPerProduct || 1.27} tce/t，吨酒新鲜水耗 ${data.waterPerProduct || 18.6} m³/t；其中酿造车间、锅炉房与制曲车间是能耗与水耗的主要集中区域。`,
  ))

  out.push(captionPara('表 3-1  主要能耗及水耗指标'))
  out.push(buildTable(
    ['指标', '单位', '行业Ⅰ级值', '行业Ⅱ级值', '本企业实际', '评级层次'],
    data.energyIndicators || [
      ['吨酒综合能耗', 'tce/t',  '≤1.10', '≤1.40', '1.27', 'Ⅱ级'],
      ['吨酒新鲜水耗', 'm³/t',   '≤16.0', '≤22.0', '18.6', 'Ⅱ级'],
      ['吨酒蒸汽消耗', 't/t',    '≤4.5',  '≤6.0',  '5.4',  'Ⅱ级'],
      ['吨酒电耗',     'kWh/t',  '≤620',  '≤780',  '710',  'Ⅱ级'],
    ],
    [22, 12, 14, 14, 18, 20],
  ))

  out.push(h2('3.2 污染物排放与碳排放'))
  out.push(bodyPara(
    `企业有组织废气排放主要为锅炉烟气，配套布袋除尘 + 半干法脱硫；无组织排放主要来自原料粉碎、酒醅堆放工序。废水主要为冷却废水与酿造废水，已建有 ${data.wwtCapacity || '500'} m³/d 处理设施，处理出水按一级标准排入污水管网。年综合 CO₂ 排放量约 ${data.co2Emission || '14,800'} t。`,
  ))

  out.push(h2('3.3 清洁生产水平对标'))
  out.push(bodyPara(
    `依照 T/CAEPI 92-2024 评价指标体系，对生产工艺及装备、能源消耗、水资源消耗、原/辅料消耗、资源综合利用、污染物产生与排放、碳排放、产品特征、清洁生产管理共 9 大类指标进行评级，初步评级结果如下表。`,
  ))
  out.push(captionPara('表 3-2  清洁生产评价指标分类评级'))
  out.push(buildTable(
    ['一级指标', '权重', 'Ⅰ级数', 'Ⅱ级数', 'Ⅲ级数', '不达标数', '小计'],
    data.indicatorSummary || [
      ['生产工艺及装备', '0.10', '2', '3', '1', '0', '6'],
      ['能源消耗',       '0.10', '1', '3', '0', '0', '4'],
      ['水资源消耗',     '0.10', '1', '2', '1', '0', '4'],
      ['原/辅料消耗',    '0.05', '1', '2', '0', '0', '3'],
      ['资源综合利用',   '0.15', '2', '2', '1', '0', '5'],
      ['污染物产生与排放','0.10','2', '3', '0', '0', '5'],
      ['碳排放',         '0.10', '1', '1', '1', '0', '3'],
      ['产品特征',       '0.10', '2', '1', '0', '0', '3'],
      ['清洁生产管理',   '0.20', '3', '2', '0', '0', '5'],
    ],
    [22, 10, 12, 12, 12, 14, 18],
  ))

  out.push(pageBreak())
  return out
}

function buildCh4Analysis(data) {
  const out = []
  out.push(h1('四、问题分析与目标设置'))

  out.push(h2('4.1 重点问题清单'))
  const problems = data.problemList || [
    '酿造车间冷却水循环利用率仍偏低，部分车间存在「一次水」直排现象。',
    '锅炉系统经济运行时间占比不足 75%，存在阶段性低负荷运行。',
    '废酒糟综合利用率约 78%，距 Ⅰ 级水平（≥90%）仍有差距。',
    '部分包装材料尚未全部使用可循环或环保型材质。',
    '能源管理体系信息化程度偏低，缺乏分车间、分工序的能耗在线监测。',
  ]
  problems.forEach((p, i) => {
    out.push(bodyParaRuns(
      [_run(`（${i + 1}）`, { bold: true }), _run(p)],
    ))
  })

  out.push(h2('4.2 原因深度分析'))
  out.push(bodyPara(
    `综合运用流程图法、物料衡算法、鱼骨图法对上述问题逐项分析，识别出根因主要集中在：设备老化与自动化水平不足、操作规程执行偏差、计量与监测体系不完整、激励机制偏弱等四个方面。`,
  ))

  out.push(h2('4.3 清洁生产目标'))
  out.push(captionPara('表 4-1  清洁生产近期 / 中长期目标'))
  out.push(buildTable(
    ['指标', '基准值（2025）', '近期目标（1 年内）', '中长期目标（3 年内）'],
    data.goals || [
      ['吨酒综合能耗 tce/t',  '1.27', '≤1.18', '≤1.10'],
      ['吨酒新鲜水耗 m³/t',   '18.6', '≤17.0', '≤15.5'],
      ['废酒糟综合利用率 %', '78',   '≥85',   '≥92'],
      ['吨酒 CO₂ 排放 t/t',   '2.76', '≤2.55', '≤2.30'],
      ['废水回用率 %',        '36',   '≥50',   '≥65'],
    ],
    [30, 22, 24, 24],
  ))

  out.push(pageBreak())
  return out
}

function buildCh5Solution(data) {
  const out = []
  out.push(h1('五、清洁生产方案研制与实施'))

  out.push(h2('5.1 无/低费方案'))
  out.push(captionPara('表 5-1  无/低费方案汇总'))
  out.push(buildTable(
    ['编号', '方案名称', '投资(万元)', '年节约(万元)', '回收期(年)'],
    data.lowCostSolutions || [
      ['L-01', '冷却水循环利用改造',     '8',   '36', '0.3'],
      ['L-02', '酿造车间操作规程优化',   '2',   '18', '0.2'],
      ['L-03', '锅炉运行参数寻优',       '5',   '24', '0.3'],
      ['L-04', '酒糟分级利用试点',       '6',   '20', '0.4'],
      ['L-05', '车间能耗计量补全',       '12',  '14', '1.0'],
    ],
    [12, 36, 18, 18, 16],
  ))

  out.push(h2('5.2 中/高费方案'))
  out.push(captionPara('表 5-2  中/高费方案汇总'))
  out.push(buildTable(
    ['编号', '方案名称', '投资(万元)', '年节约(万元)', '回收期(年)', '减排量'],
    data.highCostSolutions || [
      ['H-01', '锅炉房 MVR 余热回收',          '320', '180', '2.0', '蒸汽 ↓ 12%'],
      ['H-02', '酒糟 → 蛋白饲料综合利用车间', '680', '290', '2.5', '废渣 100% 利用'],
      ['H-03', '车间能源管理系统（EMS）',      '210', '90',  '2.4', '电耗 ↓ 8%'],
    ],
    [12, 32, 14, 14, 12, 16],
  ))

  out.push(h2('5.3 实施进度与保障措施'))
  out.push(bodyPara(
    `项目实施由清洁生产领导小组统筹推进，重点保障措施包括：① 落实"一把手负责制"，把清洁生产纳入年度经营目标；② 设立专项资金（${data.fundBudget || 1320} 万元）确保中/高费方案按期实施；③ 健全能耗、水耗、污染物排放三本台账，纳入信息化管理平台；④ 与高校或研究院合作开展工艺优化研究，引入第三方监督。`,
  ))

  out.push(pageBreak())
  return out
}

function buildCh6Summary(data) {
  const out = []
  out.push(h1('六、成果总结'))

  out.push(h2('6.1 综合评价指数与等级'))
  const score = data.summary.score
  const grade = data.summary.grade
  out.push(bodyParaRuns([
    _run('综合评价指数计算结果：', { bold: true }),
    _run(`Y_Ⅰ=${score.yI}、Y_Ⅱ=${score.yII}、Y_Ⅲ=${score.yIII}。`),
  ]))
  out.push(bodyParaRuns([
    _run('整体清洁生产水平判定：', { bold: true }),
    _run(`${grade}（依据 GB/T 33761、T/CAEPI 92-2024）。`),
  ]))

  out.push(h2('6.2 各类指标得分'))
  out.push(captionPara('表 6-1  9 类一级指标加权得分（百分制）'))
  out.push(buildTable(
    ['一级指标', '权重', 'Y_Ⅰ', 'Y_Ⅱ', 'Y_Ⅲ'],
    data.summary.categoryScores || [
      ['生产工艺及装备',   '0.10', '85', '95', '100'],
      ['能源消耗',         '0.10', '78', '92', '100'],
      ['水资源消耗',       '0.10', '76', '88', '100'],
      ['原/辅料消耗',      '0.05', '82', '95', '100'],
      ['资源综合利用',     '0.15', '80', '93', '100'],
      ['污染物产生与排放', '0.10', '90', '100','100'],
      ['碳排放',           '0.10', '75', '88', '100'],
      ['产品特征',         '0.10', '92', '100','100'],
      ['清洁生产管理',     '0.20', '88', '96', '100'],
    ],
    [32, 12, 18, 18, 20],
  ))

  out.push(h2('6.3 主要发现'))
  ;(data.summary.findings || [
    '本次审核共识别问题 12 项，其中限定性指标全部达到 Ⅱ 级及以上。',
    '无/低费方案 5 项预计年节约 112 万元，平均回收期 0.4 年。',
    '中/高费方案 3 项总投资 1,210 万元，预计年节约 560 万元、综合减排显著。',
    '能源管理体系信息化为短板，建议优先实施。',
  ]).forEach((p, i) => {
    out.push(bodyParaRuns([_run(`${i + 1}. `, { bold: true }), _run(p)]))
  })

  out.push(h2('6.4 改进方案与预期效益'))
  out.push(captionPara('表 6-2  方案实施后主要指标预期改善'))
  out.push(buildTable(
    ['指标', '现状(2025)', '预期(2026)', '改善幅度'],
    data.summary.benefits || [
      ['吨酒综合能耗 tce/t',   '1.27', '1.15', '↓ 9.4%'],
      ['吨酒新鲜水耗 m³/t',    '18.6', '16.8', '↓ 9.7%'],
      ['废水回用率 %',         '36',   '52',   '↑ 16 pct'],
      ['吨酒 CO₂ 排放 t/t',    '2.76', '2.50', '↓ 9.4%'],
      ['废酒糟综合利用率 %',   '78',   '88',   '↑ 10 pct'],
    ],
    [34, 22, 22, 22],
  ))

  out.push(h2('6.5 后续工作建议'))
  ;(data.summary.suggestions || [
    '建立清洁生产长效推进机制，将其纳入企业年度经营和绩效考核。',
    '深化精细化能源/水管理，1 年内完成车间级 EMS 与水平衡监测全覆盖。',
    '加大资源综合利用投入，推动酒糟、底锅水、冷却水的高值化利用。',
    '加强清洁生产专项培训，培养"懂工艺 + 懂环保"的复合型骨干。',
    '在送审稿评审通过后 2 个月内完成实施稿编制，并提请验收。',
  ]).forEach((p, i) => {
    out.push(bodyParaRuns([_run(`${i + 1}. `, { bold: true }), _run(p)]))
  })

  return out
}

/* ============================================================
 *  主入口
 * ============================================================ */

/**
 * 生成清洁生产审核报告 Word 文档
 * @param {object} data       由 mockReportData() 或调用方组装的数据
 * @param {object} options    预留扩展
 * @returns {Promise<Blob>}
 */
export async function generateLiquorReport(data, options = {}) {
  const reportTitle = `${data.enterprise.enterpriseName || ''}清洁生产审核报告`

  const doc = new Document({
    creator: data.techProvider || '清洁生产审核平台',
    title: reportTitle,
    description: '由白酒行业清洁生产审核平台自动生成',
    styles: {
      default: {
        document: {
          run: { font: FONT.BODY, size: SIZE.XIAO_SI },
          paragraph: {
            spacing: { line: 360, lineRule: LineRuleType.AUTO, before: 120 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
            size: { orientation: PageOrientation.PORTRAIT },
          },
        },
        children: [
          ...buildCover(data),
          ...buildInsideTitle(data),
          // 主标题
          h1(reportTitle),
          ...buildCh1Enterprise(data),
          ...buildCh2Organization(data),
          ...buildCh3Survey(data),
          ...buildCh4Analysis(data),
          ...buildCh5Solution(data),
          ...buildCh6Summary(data),
        ],
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  return blob
}

/** 生成下载文件名 */
export function buildReportFileName(enterprise, stage = '送审稿') {
  const name = enterprise?.enterpriseName || '企业'
  const date = new Date()
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `${name}清洁生产审核报告（${stage}）_${ymd}.docx`
}

/* ============================================================
 *  Mock 数据组装
 * ============================================================ */

/**
 * 根据企业基础信息（来自 store.current）生成完整报告数据
 * 真实数据接入时，只需替换返回对象内对应字段。
 */
export function mockReportData(enterprise = {}, overrides = {}) {
  // 简单的中文标签映射，避免引入额外依赖
  const INDUSTRY_LABEL = {
    baijiu: '白酒', wine: '葡萄酒', beer: '啤酒',
    huangjiu: '黄酒', fruit: '果酒', other: '其他',
  }
  const NATURE_LABEL = {
    state: '国有企业', private: '民营企业', foreign: '外资企业',
    joint: '合资企业', collective: '集体企业', individual: '个体工商户',
    shareholding: '股份制企业', other: '其他',
  }

  const date = new Date()
  const ymd = `${date.getFullYear()} 年 ${String(date.getMonth() + 1).padStart(2, '0')} 月 ${String(date.getDate()).padStart(2, '0')} 日`

  const data = {
    enterprise: {
      enterpriseId:   enterprise.enterpriseId,
      enterpriseName: enterprise.enterpriseName || '示例白酒有限公司',
      creditCode:     enterprise.creditCode || '91510700XXXXXXXXX0',
      city:           enterprise.city || '——',
      county:         enterprise.county || '',
      industry:       enterprise.industry,
      industryLabel:  INDUSTRY_LABEL[enterprise.industry] || '白酒',
      enterpriseNature: enterprise.enterpriseNature,
      natureLabel:    NATURE_LABEL[enterprise.enterpriseNature] || '民营企业',
      legalPerson:    enterprise.legalPerson || '——',
      mainProducts:   enterprise.mainProducts || '浓香型白酒、调味酒',
      address:        enterprise.address || '——',
    },
    reportNo:       `CP-${new Date().getFullYear()}-${String(enterprise.enterpriseId || 1).padStart(4, '0')}`,
    reportStage:    '送审稿',
    reportDate:     ymd,
    techProvider:   '某清洁生产技术服务有限公司',
    projectLeader:  '张工',

    staffCount:     280,
    plantArea:      86,
    buildingArea:   42,

    consultantCount: 4,
    trainingCount:   6,
    trainingPersonTimes: 320,

    energyUseTotal:   '6,820',
    energyPerProduct: 1.27,
    waterPerProduct:  18.6,
    wwtCapacity:      '500',
    co2Emission:      '14,800',
    fundBudget:       1320,

    summary: {
      score: { yI: 78.6, yII: 91.2, yIII: 100 },
      grade: 'Ⅱ 级（准入水平）',
      categoryScores: null,
      findings: null,
      benefits: null,
      suggestions: null,
    },
  }

  return { ...data, ...overrides }
}
