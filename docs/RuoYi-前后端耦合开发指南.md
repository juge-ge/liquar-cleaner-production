# RuoYi-Vue3 前后端耦合开发指南

> 适用场景：用 RuoYi 自带代码生成器生成了 CRUD 模板（5 个 Java + 1 个 XML + 1 个 SQL + 1 个前端 JS/Vue），数据库表已建好，前端已有自定义 vxe-table 页面，需要把生成的代码"接入"自定义前端，最终落库到 MySQL。
>
> 实战案例：`BusEnterpriseInfo`（白酒行业审核 - 企业信息管理）

---

## 目录

1. [整体架构图](#一整体架构图)
2. [代码生成器产出的 8 个文件](#二代码生成器产出的-8-个文件)
3. [10 步标准流程](#三10-步标准流程含每步检查点)
4. [前端字段对齐规则](#四前端字段对齐规则)
5. [踩坑速查](#五踩坑速查最重要)
6. [完整示例：BusEnterpriseInfo](#六完整示例busenterpriseinfo)
7. [验证清单](#七验证清单)

---

## 一、整体架构图

```mermaid
flowchart LR
    Browser[浏览器 :80] -->|"/dev-api/*"| Vite[Vite 开发服务器]
    Vite -->|"代理 → 8080"| Backend[RuoYi Backend :8080]
    Backend -->|"MyBatis"| MySQL[(MySQL 业务表)]

    subgraph Frontend["前端 src/"]
        Page[views/xxx/list.vue<br/>vxe-table 列表] -->|"调用"| ApiJs[api/xxx/yyy.js<br/>HTTP 封装]
        Workspace[views/xxx/workspace.vue] -->|"读"| Store[store/modules/xxx.js<br/>Pinia]
        Store -->|"调用"| ApiJs
        ApiJs -->|"axios"| Vite
    end

    subgraph BackendCode["后端 ruoyi-admin + ruoyi-system"]
        Ctrl["Controller<br/>(放 ruoyi-admin)"] --> Svc["Service Impl<br/>(放 ruoyi-system)"]
        Svc --> Mp["Mapper Interface<br/>(放 ruoyi-system)"]
        Mp --> Xml["Mapper XML<br/>(放 ruoyi-system)"]
        Xml --> MySQL
    end
    Backend -.包含.-> BackendCode
```

**关键端口约定**

| 名称 | 端口 | 说明 |
|---|---|---|
| 前端 Vite | 80（或自定义） | 用户访问的前端页面 |
| 后端 SpringBoot | 8080 | RuoYi-admin 监听端口 |
| Vite 代理前缀 | `/dev-api/` | 在 `vite.config.js` 配置，自动剥离前缀转发到 8080 |
| 浏览器实际请求 | `/dev-api/liquor/enterprise/list` | Vite 转给后端时变为 `/liquor/enterprise/list` |

---

## 二、代码生成器产出的 8 个文件

RuoYi 后台「系统工具 → 代码生成」按表生成代码后，下载 zip，解压得到：

```
xxx (1)/
├─ infoMenu.sql                                    # 菜单 SQL（一般不用执行，原因见下文）
├─ main/
│  ├─ java/com/ruoyi/system/
│  │  ├─ controller/XxxController.java             # ★ 控制器，需要改包路径
│  │  ├─ domain/Xxx.java                           # 实体（直接复制）
│  │  ├─ mapper/XxxMapper.java                     # Mapper 接口（直接复制）
│  │  ├─ service/IXxxService.java                  # Service 接口（直接复制）
│  │  └─ service/impl/XxxServiceImpl.java          # Service 实现（直接复制）
│  └─ resources/mapper/system/XxxMapper.xml        # Mapper XML（直接复制）
└─ vue/
   └─ api/system/xxx.js                            # 前端 API 封装（参考即可）
```

---

## 三、10 步标准流程（含每步检查点）

### Step 1️⃣ 后端 Java 文件落位（注意 Controller 位置！）

| 文件 | 复制到 | 包名 |
|---|---|---|
| `Xxx.java` | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/domain/` | 不变：`com.ruoyi.system.domain` |
| `XxxMapper.java` | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/mapper/` | 不变：`com.ruoyi.system.mapper` |
| `IXxxService.java` | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/service/` | 不变：`com.ruoyi.system.service` |
| `XxxServiceImpl.java` | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/service/impl/` | 不变：`com.ruoyi.system.service.impl` |
| `XxxMapper.xml` | `RuoYi-Vue/ruoyi-system/src/main/resources/mapper/system/` | 不变 |
| **`XxxController.java`** | **⚠️ `RuoYi-Vue/ruoyi-admin/src/main/java/com/ruoyi/web/controller/system/`** | **⚠️ 改为：`com.ruoyi.web.controller.system`** |

> **🚨 第一个大坑**：代码生成器把 Controller 的包名写成 `com.ruoyi.system.controller`，按这个路径放进 `ruoyi-system` 模块**会运行失败**。原因：
> - RuoYi 官方所有 Controller 都在 `ruoyi-admin` 模块（看 `SysUserController` 等）
> - `ruoyi-system` 的 `pom.xml` 只依赖 `ruoyi-common`，没有 spring-web，IDEA 在新建 controller 目录时不一定能正确扫描
> - 现象：访问接口报 `NoResourceFoundException`，Spring 把 URL 当静态资源去找
>
> **正确做法**：复制 Controller 到 `ruoyi-admin/src/main/java/com/ruoyi/web/controller/system/`，并把第一行包名改成 `package com.ruoyi.web.controller.system;`

**检查点**：在 `ruoyi-admin/.../web/controller/system/` 下能看到你的新 Controller，跟 `SysUserController` 等并列。

---

### Step 2️⃣ 改造 Controller（URL + 权限标识）

代码生成器默认用 `system:xxx:*` 作为权限标识，URL 是 `/system/xxx`。如果你的菜单/权限按业务模块命名（推荐），需要替换成业务前缀：

```java
// 改前 → 改后
@RequestMapping("/system/info")          → @RequestMapping("/liquor/enterprise")
@ss.hasPermi('system:info:list')         → @ss.hasPermi('liquor:enterprise:list')
@ss.hasPermi('system:info:export')       → @ss.hasPermi('liquor:enterprise:export')
@ss.hasPermi('system:info:query')        → @ss.hasPermi('liquor:enterprise:query')
@ss.hasPermi('system:info:add')          → @ss.hasPermi('liquor:enterprise:add')
@ss.hasPermi('system:info:edit')         → @ss.hasPermi('liquor:enterprise:edit')
@ss.hasPermi('system:info:remove')       → @ss.hasPermi('liquor:enterprise:remove')
```

**检查点**：用 `Ctrl+F` 搜 `system:info`，应该 0 处结果。

---

### Step 3️⃣ 数据库菜单 SQL —— **不要直接执行**

代码生成的 `infoMenu.sql` 用的是 `system:info:*` 权限字符 + URL `/system/info`。如果你前端菜单已经按 `liquor:enterprise:*` 自定义了（推荐做法），**执行这个 SQL 会出现重复菜单**，制造混乱。

**正确做法**：保留 SQL 文件作参考，菜单/按钮权限通过 RuoYi 后台「系统管理 → 菜单管理」手动配置：

| 菜单名 | 权限字符 | 类型 |
|---|---|---|
| 企业管理 | `liquor:enterprise:list` | 菜单 |
| 企业新增 | `liquor:enterprise:add` | 按钮 |
| 企业修改 | `liquor:enterprise:edit` | 按钮 |
| 企业删除 | `liquor:enterprise:remove` | 按钮 |
| 企业查询 | `liquor:enterprise:query` | 按钮 |
| 企业导出 | `liquor:enterprise:export` | 按钮 |

---

### Step 4️⃣ 前端 API 封装

参考代码生成器输出的 `vue/api/system/xxx.js`，**改 URL 前缀** + **改方法名**，新建 `src/api/<业务模块>/<业务对象>.js`：

```js
// src/api/liquor/enterprise.js
import request from '@/utils/request'

// 查询企业信息列表
export function listEnterprise(query) {
  return request({
    url: '/liquor/enterprise/list',
    method: 'get',
    params: query
  })
}

// 查询企业信息详细
export function getEnterprise(enterpriseId) {
  return request({
    url: '/liquor/enterprise/' + enterpriseId,
    method: 'get'
  })
}

// 新增企业信息
export function addEnterprise(data) {
  return request({
    url: '/liquor/enterprise',
    method: 'post',
    data: data
  })
}

// 修改企业信息（注意 PUT 的 data 必须包含主键）
export function updateEnterprise(data) {
  return request({
    url: '/liquor/enterprise',
    method: 'put',
    data: data
  })
}

// 删除企业信息（多个 ID 用英文逗号拼接）
export function delEnterprise(enterpriseIds) {
  return request({
    url: '/liquor/enterprise/' + enterpriseIds,
    method: 'delete'
  })
}
```

**RuoYi 五接口标准 URL 规范**

| 操作 | HTTP | URL | 备注 |
|---|---|---|---|
| 列表 | GET | `/<模块>/<对象>/list` | 分页用 query |
| 详情 | GET | `/<模块>/<对象>/{id}` | RESTful 风格 |
| 新增 | POST | `/<模块>/<对象>` | body 不带 id |
| 修改 | PUT | `/<模块>/<对象>` | body **必须带 id** |
| 删除 | DELETE | `/<模块>/<对象>/{ids}` | 多个 id 用 `,` 拼接 |

---

### Step 5️⃣ 改造 Pinia Store（接入真实 API）

如果原本前端用 mock 数据 + sessionStorage，现在要全部改成调真实接口：

```js
// src/store/modules/liquorEnterprise.js
import {
  listEnterprise, addEnterprise, updateEnterprise, delEnterprise,
} from '@/api/liquor/enterprise'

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
        this.list = res.rows || []
        this.total = res.total ?? this.list.length
        return this.list
      } finally {
        this.loading = false
      }
    },
    async create(payload) {
      await addEnterprise(payload)
      await this.fetchList()
    },
    async update(id, payload) {
      // ⚠️ PUT 必须带主键
      await updateEnterprise({ ...payload, enterpriseId: id })
      await this.fetchList()
    },
    async remove(id) {
      await delEnterprise(id)
      await this.fetchList()
    },
    async removeBatch(ids) {
      if (!ids?.length) return
      await delEnterprise(ids.join(','))
      await this.fetchList()
    },
  },
})
export default useLiquorEnterpriseStore
```

> **关键点**：
> - 列表接口的返回结构是 `{ rows: [...], total: 100 }`（RuoYi `TableDataInfo` 标准）
> - 修改用 `PUT`，body **必须包含主键字段**，否则后端 `update by id` 会失败
> - 前端"独有字段"（如 `phaseStatus`、`isMain` 等后端表里没有的字段），不要发到后端，需要用 `delete payload.xxx` 剔除

---

### Step 6️⃣ 改造前端 Vue 组件（字段对齐 + 调 store）

**重要：前端字段名必须和后端 Java Entity 一致**（不一致也不会报错，只是查不到数据）。

详见 [第四节：前端字段对齐规则](#四前端字段对齐规则)。

---

### Step 7️⃣ 启动后端（Maven 命令的正确姿势）

> **🚨 第二个大坑**：跨模块改了代码后，启动命令容易踩坑。

**❌ 错误做法 1**：单独跑 admin 不带 `-am`

```bash
mvn spring-boot:run -pl ruoyi-admin
```

→ 报错：`找不到符号 类 BusEnterpriseInfo`，因为 ruoyi-system 没有先 install 到本地仓库。

**❌ 错误做法 2**：加 `-am` 想让 Maven 自动构建依赖

```bash
mvn spring-boot:run -pl ruoyi-admin -am
```

→ 报错：`Unable to find a suitable main class`，因为 `spring-boot:run` 会在 reactor 里**每个模块上都跑一遍**，根 POM 项目没有 main class 直接失败。

**✅ 正确做法**：先 `install` 全部模块，再 `run` admin

```bash
cd RuoYi-Vue
mvn install -DskipTests           # 第一步：安装所有 7 个模块到本地 Maven 仓库
mvn spring-boot:run -pl ruoyi-admin   # 第二步：启动 admin
```

**记忆口诀**：

| 场景 | 命令 |
|---|---|
| 改了**跨模块的 Java 类**（新加 controller、entity 等） | 必须先 `mvn install -DskipTests`，再 `mvn spring-boot:run -pl ruoyi-admin` |
| 只改了 admin 模块内的代码 | 直接 `mvn spring-boot:run -pl ruoyi-admin` |
| 只改了 yml 配置 | 重启即可（同上） |
| 只改了前端 | `npm run dev`（前端独立） |

**✨ 最省心的方式**：用 IntelliJ IDEA 打开 `RuoYi-Vue` 根目录，右键 `RuoYiApplication.main()` → `Run`，IDEA 自动处理多模块依赖，DevTools 改完代码自动重启。

---

### Step 8️⃣ 配置 Swagger 分组（让新接口可见）

> **🚨 第三个大坑**：Swagger UI 默认只显示「测试模块」5 个接口，新加的业务接口看不到。

**原因**：RuoYi `application.yml` 默认只配了一个分组扫描 `com.ruoyi.web.controller.tool`：

```yaml
springdoc:
  group-configs:
    - group: 'default'
      display-name: '测试模块'
      paths-to-match: '/**'
      packages-to-scan: com.ruoyi.web.controller.tool
```

**修复**：增加 `system` 和你的业务模块分组：

```yaml
springdoc:
  api-docs:
    path: /v3/api-docs
  swagger-ui:
    enabled: true
    path: /swagger-ui.html
    tags-sorter: alpha
  group-configs:
    - group: 'default'
      display-name: '测试模块'
      paths-to-match: '/**'
      packages-to-scan: com.ruoyi.web.controller.tool
    - group: 'system'
      display-name: '系统管理'
      paths-to-match: '/**'
      packages-to-scan: com.ruoyi.web.controller.system,com.ruoyi.web.controller.monitor,com.ruoyi.web.controller.common
    - group: 'liquor'
      display-name: '白酒审核'
      paths-to-match: '/liquor/**'
      packages-to-scan: com.ruoyi.web.controller.system
```

> **重要提示**：Swagger 看不到 ≠ 接口不存在。Swagger 只是文档展示，是否被分组 `packages-to-scan` 命中决定是否显示。**接口实际可访问性**取决于 Spring 是否注册了 RequestMapping，与 Swagger 无关。

**验证 Swagger**：访问 `http://localhost:8080/swagger-ui/index.html`，右上角下拉框选「白酒审核」，能看到 5 个 `/liquor/enterprise/*` 接口。

---

### Step 9️⃣ 重新登录前端（让权限刷新）

新菜单/新权限要在前端生效，必须**退出 → 重新登录**，让动态路由 + 按钮权限重新拉取一次。否则即使后端权限分配了，前端也看不到按钮、调接口报 403。

---

### Step 🔟 跑一次完整 CRUD 闭环

按下面顺序验证每一个接口都打通了：

1. **列表查询**：进入页面，列表为空（数据库无数据）
2. **新增**：点「新增」填表保存 → 浏览器 F12 看 Network → `POST /dev-api/liquor/enterprise` 返回 `{ code: 200 }` → 列表刷新出现新行 → MySQL 表里有新记录
3. **编辑**：点「编辑」改字段保存 → `PUT /dev-api/liquor/enterprise` 200 → 列表显示新值
4. **删除**：点「删除」确认 → `DELETE /dev-api/liquor/enterprise/{id}` 200 → 行消失
5. **批量删除**：勾多行点「批量删除」→ `DELETE /dev-api/liquor/enterprise/1,2,3` 200

---

## 四、前端字段对齐规则

代码生成器生成的 Java Entity 字段名遵循驼峰命名（如 `enterpriseName`），数据库列用下划线（如 `enterprise_name`），MyBatis 通过 XML 的 `<resultMap>` 自动映射。

**前端调用接口时，请求/响应的字段名 = Java Entity 字段名（不是数据库列名）**。

### 案例：`bus_enterprise_info` 表的字段映射

| 数据库列 | Java Entity 字段 | 前端字段 | 说明 |
|---|---|---|---|
| `enterprise_id` | `enterpriseId` | `enterpriseId` | 主键 |
| `enterprise_name` | `enterpriseName` | `enterpriseName` | ⚠️ 不要叫 `name` |
| `credit_code` | `creditCode` | `creditCode` | |
| `city` | `city` | `city` | |
| `county` | `county` | `county` | |
| `enterprise_nature` | `enterpriseNature` | `enterpriseNature` | ⚠️ 不要叫 `nature` |
| `legal_person` | `legalPerson` | `legalPerson` | |
| `industry` | `industry` | `industry` | |
| `main_products` | `mainProducts` | `mainProducts` | ⚠️ 不要叫 `mainProduct` |
| `address` | `address` | `address` | |

**前端字段不对齐的现象**

| 现象 | 大概率原因 |
|---|---|
| 列表能加载但所有字段显示 `-` 或空 | 前端用 `row.name`，但后端返回的是 `row.enterpriseName` |
| 新增提交成功但数据库字段是 NULL | 前端 payload 用 `name: 'xxx'`，后端 Entity 收的是 `enterpriseName`，反序列化时丢弃 |
| 修改后数据没变 | 前端 PUT 没带主键 `enterpriseId`，后端 `update where id` 影响 0 行 |

---

## 五、踩坑速查（最重要）

| 序号 | 现象 | 原因 | 解决 |
|---|---|---|---|
| 1 | 启动报 `找不到符号 类 BusEnterpriseInfo` | 跨模块改了代码，admin 编译时 ruoyi-system 还没 install 到本地仓库 | 先 `mvn install -DskipTests`，再 `mvn spring-boot:run -pl ruoyi-admin` |
| 2 | `mvn spring-boot:run -pl ruoyi-admin -am` 报 `Unable to find a suitable main class` | `-am` 把根 POM 也加进 reactor，spring-boot:run 在每个模块跑，根项目没 main class | 不要加 `-am`，改用「先 install 后 run」两步走 |
| 3 | 启动成功但访问接口报 `NoResourceFoundException` / `No static resource liquor/enterprise/list` | Controller 没被 Spring 扫描成 Bean，URL 被当成静态资源 | Controller 必须放在 `ruoyi-admin/.../web/controller/system/` 包下，包名改为 `com.ruoyi.web.controller.system` |
| 4 | Swagger 只能看到「测试模块」，看不到新接口 | `application.yml` 的 `springdoc.group-configs.packages-to-scan` 只扫了 tool 包 | 加 `system` 和业务模块分组（参考 Step 8） |
| 5 | 前端新增企业按钮没出现 / 报 403 | 菜单按钮权限没分配，或登录态是改权限前的旧 token | 「角色管理」给当前角色分配 `liquor:enterprise:add` 权限 + **重新登录** |
| 6 | 前端列表全部字段是 `-` | 字段名不对齐 | 检查 Java Entity 字段名 vs 前端代码字段名，必须完全一致 |
| 7 | 修改保存"成功"但数据库没变 | PUT body 缺主键 `enterpriseId` | store 的 `update` 方法里强制 `{ ...payload, enterpriseId: id }` |
| 8 | 列表筛选条件不生效 | Mapper XML 的 `<where>` 块里没写这个字段 | 在 `XxxMapper.xml` 加 `<if test="xxx != null and xxx != ''">AND xxx = #{xxx}</if>`，或前端二次过滤 |

---

## 六、完整示例：BusEnterpriseInfo

### 6.1 文件清单（共改/新增 12 个文件）

**后端（6 个文件）**

| 文件 | 路径 |
|---|---|
| Controller | `RuoYi-Vue/ruoyi-admin/src/main/java/com/ruoyi/web/controller/system/BusEnterpriseInfoController.java` |
| Entity | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/domain/BusEnterpriseInfo.java` |
| Mapper Interface | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/mapper/BusEnterpriseInfoMapper.java` |
| Service Interface | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/service/IBusEnterpriseInfoService.java` |
| Service Impl | `RuoYi-Vue/ruoyi-system/src/main/java/com/ruoyi/system/service/impl/BusEnterpriseInfoServiceImpl.java` |
| Mapper XML | `RuoYi-Vue/ruoyi-system/src/main/resources/mapper/system/BusEnterpriseInfoMapper.xml` |

**前端（5 个文件）**

| 文件 | 路径 | 作用 |
|---|---|---|
| API 封装 | `src/api/liquor/enterprise.js` | 5 个 HTTP 接口 |
| Pinia Store | `src/store/modules/liquorEnterprise.js` | 数据 + actions |
| 列表页 | `src/views/liquor/enterprise/list.vue` | vxe-table 列表 + 增删改 |
| 工作台 | `src/views/liquor/enterprise/workspace.vue` | 单企业详情容器 |
| 头卡组件 | `src/views/liquor/components/EnterpriseHeader.vue` | 企业信息头部 |

**配置（1 个文件）**

| 文件 | 路径 | 改动 |
|---|---|---|
| Spring Boot 配置 | `RuoYi-Vue/ruoyi-admin/src/main/resources/application.yml` | 增加 system / liquor 两个 Swagger 分组 |

### 6.2 Controller 完整代码（关键改动）

```java
// 文件：ruoyi-admin/.../web/controller/system/BusEnterpriseInfoController.java
package com.ruoyi.web.controller.system;   // ← 改了包名

import ...
import com.ruoyi.system.domain.BusEnterpriseInfo;             // ← 跨模块引用
import com.ruoyi.system.service.IBusEnterpriseInfoService;    // ← 跨模块引用

@RestController
@RequestMapping("/liquor/enterprise")   // ← URL 改为业务前缀
public class BusEnterpriseInfoController extends BaseController
{
    @Autowired
    private IBusEnterpriseInfoService busEnterpriseInfoService;

    @PreAuthorize("@ss.hasPermi('liquor:enterprise:list')")   // ← 权限改为业务前缀
    @GetMapping("/list")
    public TableDataInfo list(BusEnterpriseInfo busEnterpriseInfo) { ... }

    // ... 其余 5 个接口同样改权限标识
}
```

### 6.3 完整请求链路示例（用户点击"新增企业"）

```
1. 用户在 list.vue 点「新增企业」按钮
   ↓
2. 弹出对话框，用户填表后点「确认新增」
   ↓
3. handleSubmit() → store.create(payload)
   ↓
4. store.create() → addEnterprise(payload)
   ↓
5. addEnterprise() → axios POST /dev-api/liquor/enterprise
   ↓
6. Vite 代理 → POST http://localhost:8080/liquor/enterprise
   ↓
7. Spring Security JwtAuthenticationTokenFilter 验 token → @PreAuthorize 验权限
   ↓
8. BusEnterpriseInfoController.add() → busEnterpriseInfoService.insertBusEnterpriseInfo()
   ↓
9. BusEnterpriseInfoServiceImpl → busEnterpriseInfoMapper.insertBusEnterpriseInfo()
   ↓
10. MyBatis 执行 BusEnterpriseInfoMapper.xml 中的 <insert> SQL
    ↓
11. MySQL bus_enterprise_info 表新增一行
    ↓
12. 响应 { code: 200, msg: "操作成功" } 返回前端
    ↓
13. store.create() 调用 fetchList() 刷新列表
    ↓
14. list.vue 用更新后的 store.list 重新渲染
```

---

## 七、验证清单

每次新模块开发完，按这个清单逐项打钩，避免漏项：

### 后端

- [ ] Controller 在 `ruoyi-admin/.../web/controller/system/` 下，包名是 `com.ruoyi.web.controller.system`
- [ ] Controller 的 `@RequestMapping` 改为业务 URL（不是默认的 `/system/xxx`）
- [ ] Controller 的所有 `@PreAuthorize` 权限标识改为业务前缀
- [ ] Entity / Mapper / Service / ServiceImpl 在 `ruoyi-system` 模块下，包名按官方约定不变
- [ ] Mapper XML 在 `ruoyi-system/src/main/resources/mapper/system/` 下
- [ ] `application.yml` 加了对应的 Swagger 分组（可选，方便调试）

### 启动

- [ ] `mvn install -DskipTests` 成功（`ruoyi → ruoyi-common → ... → ruoyi-admin` 全部 SUCCESS）
- [ ] `mvn spring-boot:run -pl ruoyi-admin` 启动成功，控制台出现 `若依启动成功`
- [ ] Swagger UI 切到对应分组能看到 5 个新接口

### 数据库

- [ ] 业务表已建好（字段名按下划线命名，例如 `enterprise_name`）
- [ ] **没有执行**代码生成器输出的 `infoMenu.sql`（避免菜单重复）
- [ ] RuoYi 后台「菜单管理」手动配好菜单 + 5/6 个按钮权限
- [ ] 「角色管理」把权限分配给当前用户的角色

### 前端

- [ ] `src/api/<模块>/<对象>.js` 5 个接口都封装好
- [ ] `src/store/modules/xxx.js` mock 数据已删，改为调真实 API
- [ ] 所有 Vue 文件中的字段名 = Java Entity 字段名
- [ ] PUT 方法的 payload 包含主键
- [ ] 列表页 `onMounted` 触发 `fetchList()`
- [ ] **退出重新登录**，让动态路由 + 权限刷新

### 端到端验证

- [ ] 列表加载正常（空表显示空状态，有数据显示数据）
- [ ] 新增 → 列表刷新 → MySQL 表新增 1 行
- [ ] 编辑 → 列表显示新值 → MySQL 表对应行字段更新
- [ ] 删除 → 列表行消失 → MySQL 表对应行删除
- [ ] 批量删除 → 选中行消失 → MySQL 表对应多行删除

---

## 附录：常用命令速查

```bash
# 前端
npm run dev                                  # 启动前端开发服务器
npm install <package>                        # 安装新依赖

# 后端（命令行方式，建议改用 IDEA）
cd RuoYi-Vue
mvn install -DskipTests                      # 改了跨模块 Java 类后必须先跑这个
mvn spring-boot:run -pl ruoyi-admin          # 启动后端

# Maven 报错排查
mvn install -DskipTests -X                   # 加 -X 看详细报错
mvn dependency:tree -pl ruoyi-admin          # 看依赖树
```

---

**文档版本**：v1.0  
**最后更新**：2026-05-07  
**关联实战案例**：`BusEnterpriseInfo`（白酒行业审核 - 企业信息管理）  
**作者备注**：本文档基于一次完整的代码生成器输出 → 自定义前端耦合的实战经历总结，所有踩坑都是真实发生过的，适合后续做新模块时直接照搬流程。
