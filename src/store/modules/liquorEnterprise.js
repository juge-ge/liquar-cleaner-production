/**
 * 白酒行业审核 - 企业数据 Store
 *
 * 数据源：真实后端接口（/liquor/enterprise/*）→ MySQL bus_enterprise_info 表
 * 字段命名与后端 Java Entity (BusEnterpriseInfo) 对齐：
 *   enterpriseId / enterpriseName / creditCode / city / county /
 *   enterpriseNature / legalPerson / industry / mainProducts / address
 *
 * phaseStatus / isMain 是「前端独有的展示字段」，后端表中没有，
 * 用浏览器 localStorage 单独保存。
 */
import {
  listEnterprise,
  addEnterprise,
  updateEnterprise,
  delEnterprise,
} from '@/api/liquor/enterprise'

const PHASE_STATUS_KEY = 'liquor_phase_status_v1'

const DEFAULT_PHASE_STATUS = () => ({
  info: 'pending',
  organization: 'pending',
  survey: 'pending',
  analysis: 'pending',
  solution: 'pending',
  summary: 'pending',
})

function loadPhaseStatusMap() {
  try {
    const raw = localStorage.getItem(PHASE_STATUS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (e) {
    console.warn('[liquorEnterprise] 读取 phaseStatus 失败', e)
    return {}
  }
}

function savePhaseStatusMap(map) {
  try {
    localStorage.setItem(PHASE_STATUS_KEY, JSON.stringify(map))
  } catch (e) {
    console.warn('[liquorEnterprise] 保存 phaseStatus 失败', e)
  }
}

/**
 * 给从后端拉到的企业对象「装饰」前端独有字段
 */
function decorate(item, phaseStatusMap) {
  const id = item.enterpriseId
  return {
    ...item,
    isMain: false,
    phaseStatus: phaseStatusMap[id] || DEFAULT_PHASE_STATUS(),
  }
}

const useLiquorEnterpriseStore = defineStore('liquorEnterprise', {
  state: () => ({
    list: [],
    total: 0,
    current: null,
    loading: false,
  }),
  getters: {
    findById: (s) => (id) =>
      s.list.find((i) => String(i.enterpriseId) === String(id)) || null,
  },
  actions: {
    async fetchList(query = {}) {
      this.loading = true
      try {
        const res = await listEnterprise(query)
        const phaseMap = loadPhaseStatusMap()
        const rows = (res.rows || []).map((item) => decorate(item, phaseMap))
        this.list = rows
        this.total = res.total ?? rows.length
        return rows
      } finally {
        this.loading = false
      }
    },

    async setCurrentById(id) {
      let found = this.findById(id)
      if (!found) {
        // 列表里没有，可能是直接进入工作台 URL（刷新场景）→ 先拉一次列表
        await this.fetchList()
        found = this.findById(id)
      }
      this.current = found ? { ...found } : null
      return this.current
    },

    clearCurrent() {
      this.current = null
    },

    async create(payload) {
      await addEnterprise(payload)
      await this.fetchList()
    },

    async update(id, payload) {
      // RuoYi 标准 PUT 接口要求 body 内带主键
      await updateEnterprise({ ...payload, enterpriseId: id })
      await this.fetchList()
      // 同步刷新 current（如果正在编辑当前企业）
      if (this.current?.enterpriseId === id) {
        const fresh = this.findById(id)
        if (fresh) this.current = { ...fresh }
      }
    },

    async remove(id) {
      await delEnterprise(id)
      if (this.current?.enterpriseId === id) this.current = null
      await this.fetchList()
    },

    async removeBatch(ids) {
      if (!ids?.length) return
      await delEnterprise(ids.join(','))
      if (this.current && ids.includes(this.current.enterpriseId)) {
        this.current = null
      }
      await this.fetchList()
    },

    /**
     * 设置某企业某阶段的状态。仅写 localStorage（前端独有逻辑）。
     */
    setPhaseStatus(id, phaseKey, status) {
      const map = loadPhaseStatusMap()
      map[id] = { ...(map[id] || DEFAULT_PHASE_STATUS()), [phaseKey]: status }
      savePhaseStatusMap(map)
      // 同步刷新内存中对应企业
      const idx = this.list.findIndex((i) => i.enterpriseId === id)
      if (idx > -1) {
        this.list[idx] = { ...this.list[idx], phaseStatus: { ...map[id] } }
      }
      if (this.current?.enterpriseId === id) {
        this.current = { ...this.current, phaseStatus: { ...map[id] } }
      }
    },
  },
})

export default useLiquorEnterpriseStore

// ====== 字典选项（前端定义，后端字段直接存 value）======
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
