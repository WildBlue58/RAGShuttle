<div align="center">
  <img src="./public/favicon.svg" width="76" height="76" alt="RAGShuttle 羽智 RAG" />
  <h1>RAGShuttle · 羽智 RAG</h1>
  <p><strong>把每个球路，问到出处。</strong></p>
  <p>面向羽毛球专业领域的可追溯 RAG 知识台。先检索知识库，再组织回答，并把依据与边界一并摆在你面前。</p>
  <p>
    <a href="https://rag-shuttle.vercel.app/"><strong>在线体验 →</strong></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/AI_SDK-4-111827?style=flat-square" alt="Vercel AI SDK 4" />
    <img src="https://img.shields.io/badge/Supabase-pgvector-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase pgvector" />
  </p>
  <p>
    <a href="#产品实景"><strong>产品实景</strong></a> ·
    <a href="#项目定位"><strong>项目定位</strong></a> ·
    <a href="#核心能力"><strong>核心能力</strong></a> ·
    <a href="#数据流"><strong>数据流</strong></a> ·
    <a href="#快速开始"><strong>快速开始</strong></a> ·
    <a href="#设计取舍"><strong>设计取舍</strong></a>
  </p>
</div>

---

## 产品实景

在线地址：[https://rag-shuttle.vercel.app/](https://rag-shuttle.vercel.app/)

<p align="center">
  <img src="./docs/screenshots/ragshuttle-desktop.png" alt="RAGShuttle 桌面端界面：场边知识台、知识边界、示例问题与来源层级" width="100%" />
</p>

<p align="center">
  <sub>最新生产构建实拍 · 1440×1000 桌面端：深绿球场语境与暖纸阅读区同屏，首屏同时交代知识范围、可点击示例、来源层级与输入入口。</sub>
</p>

| 界面信号 | 用户无需先学概念就能确认什么 |
| :--- | :--- |
| **知识边界** | 只面向羽毛球规则、技术、装备与赛事，检索不足时会明确降级提示 |
| **示例问题直达** | 规则、技术、装备三类问题一键提交，不必面对空白输入框思考怎么问 |
| **三层来源路径** | 相关片段 → 可追溯出处 → 边界提示，让“答案从哪来”成为主界面的一部分 |
| **常驻提问区** | 桌面端右侧双栏、移动端单列重排，输入框与状态反馈始终可达 |

<details>
<summary><strong>展开手机端完整页面（视口 390×844）</strong></summary>
<br />
<p align="center">
  <img src="./docs/screenshots/ragshuttle-mobile.png" alt="RAGShuttle 手机端完整页面：单列场边知识台" width="390" />
</p>
</details>

---

## 项目定位

RAGShuttle 把羽毛球规则、技术、装备与赛事知识放进一条可解释的检索链路。它希望解决专业问答里两个同样重要的问题：

- **答案从哪里来**：检索成功时，页面展示本次实际命中的片段元数据，包括条目标题、域名、相似度、更新时间与原文链接。
- **答案到哪里为止**：检索不足时会明确标注“可能不完整或不准确”，未命中知识库时提示回答缺少可追溯来源。

界面采用“场边知识台”的视觉方向。深绿球场、暖纸阅读区与羽毛球黄构成主色，首屏同时交代知识范围、示例问题、来源层级与真实检索参数。完整规范见 [`DESIGN.md`](./DESIGN.md)。

## 核心能力

| 能力 | 实现方式 |
| --- | --- |
| 专业领域 RAG | 问题生成 Embedding，通过 Supabase RPC 在 `chunks` 表做向量检索，再交由 `gpt-4o-mini` 流式作答 |
| 编号引用与来源面板 | 服务端把真实检索来源写入 AI SDK message annotation，回答支持 `[1]` 编号引用并定位到对应来源 |
| 回答边界 | 系统提示要求优先依据检索上下文，补充自身知识时必须说明可能不完整；界面在无命中时展示醒目标注 |
| 对话控制 | 示例问题直接提交，Enter 发送、Shift+Enter 换行，输入法组合期间不误发，支持停止生成、重试、复制回答与新对话 |
| 可恢复状态 | 未配置服务、网络失败和普通服务错误分别给出说明，用户问题在失败后保留 |
| 响应式与无障碍 | 桌面采用编辑式双栏，移动端重排为单列；语义标签、可见焦点、动态状态公告与 `prefers-reduced-motion` 均已覆盖 |

## 数据流

```mermaid
flowchart LR
    Q["用户问题"] --> E["text-embedding-3-small"]
    E --> V["Supabase pgvector<br/>get_relevant_chunks"]
    V -->|"最多 3 段，相似度高于 0.7"| C["检索片段与元数据"]
    C --> P["系统提示词 + 对话历史"]
    P --> L["gpt-4o-mini<br/>streamText"]
    L --> S["AI SDK Data Stream"]
    C -.->|"rag-sources 注解"| S
    S --> UI["知识台<br/>流式回答 · 编号引用 · 来源面板"]
```

接口入口位于 [`app/api/chat/route.ts`](./app/api/chat/route.ts)。检索配置集中在 [`lib/constants/index.ts`](./lib/constants/index.ts)，知识目录、示例问题与来源整理集中在 [`lib/knowledge.ts`](./lib/knowledge.ts)，种子脚本复用同一份目录。

## 界面说明

- **首屏主操作**：暖纸对话区是唯一主操作面。空状态直接提供三条可点击问题，分别覆盖规则、技术与装备。
- **来源层级**：检索片段进入回答后，正文中的编号引用与底部来源索引互相定位。来源可展开、可收起，外链在新窗口打开。
- **视觉语言**：标题使用自托管 Noto Serif SC，界面与正文使用 Noto Sans SC，品牌与规格数字使用 Barlow Condensed。球场与羽毛球主视觉为原创 SVG，无外链图片依赖。
- **状态设计**：页面区分默认、悬停、键盘焦点、提交中、生成中、错误、重试成功前状态、已复制与来源定位高亮。减弱动效模式下保留全部内容与焦点反馈。

## 快速开始

### 环境要求

- Node.js 20 或更新版本
- npm
- 可用的 OpenAI 兼容接口与 API Key
- 已启用 `pgvector` 的 Supabase 项目
- 运行种子脚本时需要本机 Chrome，供 Puppeteer 抓取公开网页

### 1. 安装依赖

```bash
git clone https://github.com/WildBlue58/RAGShuttle.git
cd RAGShuttle
npm install
```

### 2. 配置环境变量

在项目根目录创建 `.env.local`。该文件已被忽略，请勿提交真实密钥。

```env
OPENAI_API_KEY=your_openai_api_key
# 可选，用于兼容 OpenAI 协议的服务
OPENAI_API_BASE_URL=https://api.openai.com/v1

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_service_key
```

### 3. 初始化 Supabase

在 Supabase 中启用 `vector` 扩展，然后执行以下 SQL。

```sql
create table public.chunks (
  id uuid not null default gen_random_uuid(),
  content text null,
  vector extensions.vector(1536) null,
  url text null,
  date_updated timestamp without time zone default now(),
  constraint chunks_pkey primary key (id)
);

create or replace function get_relevant_chunks(
  query_vector vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  content text,
  url text,
  date_updated timestamp,
  similarity float
)
language sql stable
as $$
  select
    id,
    content,
    url,
    date_updated,
    1 - (vector <=> query_vector) as similarity
  from chunks
  where 1 - (vector <=> query_vector) > match_threshold
  order by similarity desc
  limit match_count;
$$;
```

### 4. 填充知识库并启动

```bash
npm run seed
npm run dev
```

访问 `http://localhost:3000`。

## 常用脚本

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 Turbopack 开发服务器 |
| `npm run build` | 生成生产构建并执行 Next.js 类型检查 |
| `npm run start` | 启动生产服务器 |
| `npm run type-check` | 运行 `tsc --noEmit` 严格类型检查 |
| `npm run seed` | 抓取预设条目、分块并写入向量库 |

## 项目结构

```text
RAGShuttle/
├── app/
│   ├── api/chat/route.ts      # RAG 检索、流式生成与来源注解
│   ├── fonts/                 # 自托管字体
│   ├── globals.css            # 设计令牌、响应式与状态样式
│   ├── layout.tsx             # 根布局与元数据
│   └── page.tsx               # 场边知识台主页面
├── components/
│   ├── BrandArt.tsx           # 品牌标记与原创球场示意
│   ├── ChatInput.tsx          # 自适应多行输入与输入法保护
│   ├── ChatOutput.tsx         # Markdown、编号引用、来源与复制操作
│   └── ui/                    # shadcn 风格基础组件
├── lib/
│   ├── constants/index.ts     # 检索阈值、模型与分块配置
│   ├── knowledge.ts           # 知识目录、例句与来源整理
│   └── types/index.ts         # 领域类型
├── scripts/seed.ts            # 知识库抓取与向量化脚本
├── docs/screenshots/          # 最新桌面端与手机端产品实景
├── openspec/                  # 领域变更记录与规范
├── DESIGN.md                  # 视觉规范与质量底线
└── package.json
```

## 设计取舍

本轮改版参考了以下公开项目的产品与设计决策，只吸收适合当前规模的做法：

- [Vercel AI Chatbot](https://github.com/vercel/chatbot) 的任务优先输入体验、示例问题直达提交与流式状态管理。
- [Badminton Europe](https://badmintoneurope.com/) 的体育编辑式标题力度、紧凑数字节奏与深绿场景感。
- [Kotaemon](https://github.com/Cinnamon/kotaemon)、[PrivateGPT](https://github.com/zylon-ai/private-gpt) 与 [RAGFlow](https://github.com/infiniflow/ragflow) 对来源可追溯、引用可见与低依据提示的重视。
- [LibreChat](https://github.com/LibreChat-AI/LibreChat) 与 [assistant-ui](https://github.com/assistant-ui/assistant-ui) 的回答级操作与停止生成体验。

本项目保留小体量单页架构，没有引入账户系统、持久化对话、文档上传、多模型路由或新的 UI 框架。实现细节以仓库代码为准。

## 当前范围与已知限制

- 对话保存在当前页面内存中，刷新或关闭页面后不会保留，也没有账户或历史记录功能。
- 预设知识目录包含 6 个英文维基百科条目。检索质量取决于种子内容、Embedding 与阈值配置，不代表完备的羽毛球百科。
- 只有模型在回答中使用 `[n]` 格式引用检索片段时才会出现正文编号标记。来源面板只展示本次服务端实际返回的片段，不会补造来源。
- 没有命中知识库时，模型仍可能根据已有知识回答。系统会要求其标注不确定性，界面同时显示“未命中知识库片段”的提示。
- 涉及正式比赛执裁、装备采购与运动损伤的内容应结合 BWF 最新规则、产品说明或专业意见核实。
- 仓库不包含真实密钥。部署时请自行配置 OpenAI 与 Supabase 环境变量；未配置时页面会给出明确的配置错误，不会伪造回答。

## 验证

```bash
npm run type-check
npm run build
```

生产构建包含 Next.js 类型检查。浏览器验收统一使用 ego-browser，最终界面在 1440×1000 桌面视口与 390×844 手机视口完成渲染核验。

## 更多文档

- [设计规范](./DESIGN.md)
- [部署指南](./docs/deployment.md)
- [贡献指南](./docs/contributing.md)
- [项目亮点](./docs/project-highlights.md)
- [项目结构说明](./docs/project-structure.md)
