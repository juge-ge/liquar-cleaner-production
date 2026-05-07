/**
 * 白酒行业审核 - 企业数据共享 Store（Mock）
 * 后续接入后端时，替换为请求接口即可。
 */

const STORAGE_KEY = 'liquor_enterprise_mock_v1'

const defaultEnterprises = [
  {
    id: 1,
    name: '江苏洋河酒业股份有限公司',
    creditCode: '91321324123456789X',
    city: '宿迁市',
    county: '泗阳县',
    nature: 'shareholding',
    legalPerson: '张玉柏',
    mainProduct: '浓香型白酒（梦之蓝、海之蓝、天之蓝）',
    industry: 'baijiu',
    address: '江苏省宿迁市洋河新区洋河大道118号',
    isMain: true,
    phaseStatus: { info: 'done', organization: 'in-progress', survey: 'pending', analysis: 'pending', solution: 'pending', summary: 'pending' },
  },
  {
    id: 2,
    name: '泸州老窖股份有限公司',
    creditCode: '91510500207834765K',
    city: '泸州市',
    county: '江阳区',
    nature: 'state',
    legalPerson: '刘淼',
    mainProduct: '浓香型白酒（国窖1573、特曲）',
    industry: 'baijiu',
    address: '四川省泸州市龙马潭区国窖广场',
    isMain: false,
    phaseStatus: { info: 'done', organization: 'pending', survey: 'pending', analysis: 'pending', solution: 'pending', summary: 'pending' },
  },
  {
    id: 3,
    name: '贵州茅台酒股份有限公司',
    creditCode: '915205002148236592',
    city: '遵义市',
    county: '仁怀市',
    nature: 'state',
    legalPerson: '丁雄军',
    mainProduct: '酱香型白酒（飞天茅台、茅台王子酒）',
    industry: 'baijiu',
    address: '贵州省仁怀市茅台镇茅台酒厂',
    isMain: true,
    phaseStatus: { info: 'done', organization: 'done', survey: 'in-progress', analysis: 'pending', solution: 'pending', summary: 'pending' },
  },
  {
    id: 4,
    name: '山西杏花村汾酒厂股份有限公司',
    creditCode: '911401000000000001',
    city: '吕梁市',
    county: '汾阳市',
    nature: 'shareholding',
    legalPerson: '袁清茂',
    mainProduct: '清香型白酒（青花汾酒、玻汾）',
    industry: 'baijiu',
    address: '山西省汾阳市杏花村镇杏花村汾酒厂',
    isMain: false,
    phaseStatus: { info: 'done', organization: 'in-progress', survey: 'pending', analysis: 'pending', solution: 'pending', summary: 'pending' },
  },
  {
    id: 5,
    name: '安徽古井贡酒股份有限公司',
    creditCode: '913416000000000002',
    city: '亳州市',
    county: '谯城区',
    nature: 'private',
    legalPerson: '梁金辉',
    mainProduct: '浓香型白酒（古井贡酒年份原浆）',
    industry: 'baijiu',
    address: '安徽省亳州市古井镇古井大道',
    isMain: false,
    phaseStatus: { info: 'pending', organization: 'pending', survey: 'pending', analysis: 'pending', solution: 'pending', summary: 'pending' },
  },
]

function loadFromStorage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    console.warn('[liquorEnterprise] 读取本地数据失败，使用默认数据', e)
  }
  return JSON.parse(JSON.stringify(defaultEnterprises))
}

function persistToStorage(list) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch (e) {
    console.warn('[liquorEnterprise] 持久化失败', e)
  }
}

const useLiquorEnterpriseStore = defineStore('liquorEnterprise', {
  state: () => ({
    list: loadFromStorage(),
    current: null,
  }),
  getters: {
    total: (s) => s.list.length,
    findById: (s) => (id) => s.list.find((i) => String(i.id) === String(id)) || null,
  },
  actions: {
    setCurrentById(id) {
      const found = this.findById(id)
      this.current = found ? { ...found } : null
      return this.current
    },
    clearCurrent() {
      this.current = null
    },
    create(payload) {
      const newId = (this.list.at(-1)?.id || 0) + 1
      const item = {
        id: newId,
        phaseStatus: { info: 'pending', organization: 'pending', survey: 'pending', analysis: 'pending', solution: 'pending', summary: 'pending' },
        ...payload,
      }
      this.list.push(item)
      persistToStorage(this.list)
      return item
    },
    update(id, payload) {
      const idx = this.list.findIndex((i) => i.id === id)
      if (idx > -1) {
        this.list[idx] = { ...this.list[idx], ...payload, id }
        if (this.current?.id === id) this.current = { ...this.list[idx] }
        persistToStorage(this.list)
      }
    },
    remove(id) {
      this.list = this.list.filter((i) => i.id !== id)
      if (this.current?.id === id) this.current = null
      persistToStorage(this.list)
    },
    removeBatch(ids) {
      this.list = this.list.filter((i) => !ids.includes(i.id))
      if (this.current && ids.includes(this.current.id)) this.current = null
      persistToStorage(this.list)
    },
    setPhaseStatus(id, phaseKey, status) {
      const idx = this.list.findIndex((i) => i.id === id)
      if (idx > -1) {
        this.list[idx].phaseStatus = { ...(this.list[idx].phaseStatus || {}), [phaseKey]: status }
        if (this.current?.id === id) this.current = { ...this.list[idx] }
        persistToStorage(this.list)
      }
    },
    resetMock() {
      sessionStorage.removeItem(STORAGE_KEY)
      this.list = loadFromStorage()
      this.current = null
    },
  },
})

export default useLiquorEnterpriseStore

export const INDUSTRY_OPTIONS = [
  { value: 'baijiu', label: '白酒' },
  { value: 'wine', label: '葡萄酒' },
  { value: 'beer', label: '啤酒' },
  { value: 'huangjiu', label: '黄酒' },
  { value: 'fruit', label: '果酒' },
  { value: 'other', label: '其他' },
]

export const NATURE_OPTIONS = [
  { value: 'state', label: '国有企业' },
  { value: 'private', label: '民营企业' },
  { value: 'foreign', label: '外资企业' },
  { value: 'joint', label: '合资企业' },
  { value: 'collective', label: '集体企业' },
  { value: 'individual', label: '个体工商户' },
  { value: 'shareholding', label: '股份制企业' },
  { value: 'other', label: '其他' },
]

export const PHASES = [
  { key: 'info',         title: '企业信息', desc: '基础信息确认',     icon: 'Document' },
  { key: 'organization', title: '组织与宣贯', desc: '审核小组与培训',   icon: 'UserFilled' },
  { key: 'survey',       title: '现状调研与对标', desc: '产量、能耗、排放', icon: 'DataAnalysis' },
  { key: 'analysis',     title: '问题分析与目标设置', desc: '问题清单、目标', icon: 'Aim' },
  { key: 'solution',     title: '方案研制与保障实施', desc: '方案与进度',   icon: 'Tools' },
  { key: 'summary',      title: '成果总结', desc: '审核报告',           icon: 'Trophy' },
]

export const industryLabel = (v) => INDUSTRY_OPTIONS.find((i) => i.value === v)?.label || '-'
export const natureLabel   = (v) => NATURE_OPTIONS.find((i) => i.value === v)?.label || '-'
export const natureTagType = (v) => {
  const map = {
    state: 'danger',
    private: 'success',
    foreign: 'warning',
    joint: 'warning',
    collective: 'info',
    individual: 'info',
    shareholding: 'primary',
    other: '',
  }
  return map[v] || ''
}
