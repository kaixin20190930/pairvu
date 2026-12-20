# Pairvu 模型收录待审稿 · 2026-12-20 · v1

审核状态为待确认。核验日期为北京时间 2026-12-20；证据来自本次手工补查的官方公开资料，三款模型均未出现在本次读取的主产品目录中。主产品核对基线 `7e7fe23`，冻结运营分支 `d0791c4`。本文件为人工送审记录，初次正式采集尚未开始。本次补查独立于试运行样本、采集事件和 O5 审核决定。

## 运行状态

14 天窗口为北京时间 2026-12-21 00:00 至 2027-01-04 00:00（结束时刻不含）。设备端任务已启用，两次预启动检查已记录，正式来源采集 0 次、实际模型发现事件 0、正式日报 0、暂停 0。现有 50 条到期复核事件为初始化的存量策略记录。计划来源 61 个，窗口内计划采集机会 182 次。第一轮正式采集预计 12-21 00:00，首份完整自然日报 12-22 09:00。实际采集成功率等指标当前无样本。

## A · GPT-Live-1.2 · 新档案，优先级 1

审核 ID 为 `manual-20261220-gpt-live-1-2-v1`。建议收录，拟议网址 `/models/gpt-live-1-2`。

| 模块 | 建议公开内容 |
|---|---|
| 概览、状态 | OpenAI GPT-Live-1.2，2026-12-18 发布。全双工实时语音交互模型，支持音视频会话。 |
| 规格、API、访问 | API ID `gpt-live-1.2`，Live Sessions `v1/live/sessions`。音频、文本输入和输出；视频为输入。可通过后端模型处理工具任务。公开 API 文档已列出，账户资格及实际调用未验证。上下文和输出 Token 上限未披露。 |
| 定价、成本 | OpenAI Live Sessions，USD，按会话实际时长计费，详见下表。后端模型及付费工具另计。 |
| 适用场景及评测 | 语音客服、语音助理、边听边看交互、实时指导。延迟、打断、嘈杂环境和视频费用需按实际会话验证；官方安全报告单独标注，暂无 Pairvu 独立评测数据。 |
| 权重与部署 | 未取得公开权重证据。先展示公开 API 路径。 |
| 家族与替代 | 与 GPT-Realtime 等既有实时会话产品为可比较的接入选择。迁移应验证接入协议、计费与空闲控制；需要复杂推理时核对后端模型及独立成本。 |
| 最近变更、FAQ、来源 | 2026-12-18 首发，价格核验于 2026-12-20。FAQ 说明视频费率包含音频基础费用、待机判定、按秒结算和后端费用。 |

### 拟公开价格

| 会话阶段 | USD/min | 适用条件 |
|---|---:|---|
| 活跃音频 | 0.05 | 音频会话活跃时段 |
| 活跃音频与视频 | 0.07 | 其中音频 0.05、视频增量 0.02，同一时段只取合计费率 |
| 待机 | 0.02 | 推理已经按会话配置暂停的时段 |

以 5 分钟音频、3 分钟音视频、2 分钟待机为例，基础会话费为 5×0.05 + 3×0.07 + 2×0.02 = 0.50 美元。实际按秒结算。静音和等待后端结果仍可能属于活跃阶段；初始化的计费时长抵入实际运行后的总时长。后端模型和工具费用在基础会话费用之外列示。

官方证据

- [OpenAI 模型文档](https://developers.openai.com/api/docs/models/gpt-live-1.2) — 身份、模态及调用路径。
- [OpenAI 最新 API 日志](https://developers.openai.com/api/docs/changelog) — 2026-12-18 发布条目。
- [OpenAI API 价格](https://developers.openai.com/api/docs/pricing#live-session-duration) — Live Sessions 三种费率与计费范围。
- [OpenAI 语音成本指南](https://developers.openai.com/api/docs/guides/voice-latency-cost) — 初始化、待机、后台计费。
- [OpenAI 系统卡](https://deploymentsafety.openai.com/gpt-live-1-2) — 版本、安全说明及前后端职责。

影响与独立验收

- 将新增的分钟计费类别准确传递到目录、模型详情、共享价格表、模型选取和动态对比入口；检查现有 Token 计费字段及价格筛选、排序和成本估算。为未披露的上下文和 Token 单价显示未知或不适用，价格样例保留原始 USD/min。避免音频基础费重复累计。
- 核对现有 Token 模型的显示、比较及费用计算；确认 Live 会话不会进入每百万 Token 的价格排名或月度 Token 预算。现有历史评测与成本报告保持时间口径。
- 六项现有任务的处理建议见下方。模型 ID 唯一，验证新增页、链接、索引条件、官方源及价格条件。检查现有入口与数据回归。

## B · Muse Glimmer 1.5 · 新档案，优先级 2

审核 ID 为 `manual-20261220-muse-glimmer-1-5-v1`。建议收录，拟议网址 `/models/muse-glimmer-1-5`。

| 模块 | 建议公开内容 |
|---|---|
| 概览、状态 | Meta Muse Glimmer 1.5（30B），2026-12-18 发布，面向本地 Agent 与代码任务的稠密权重模型。 |
| 规格、API、访问 | 1,048,576 Token 上下文；文本、图片和视频输入，文本输出，无音频输入；具体服务的输入输出上限依其文档，通用独立输出上限未知。第三方 DeepInfra 模型 ID `meta-models/Muse-Glimmer-1.5-30B`。 |
| 定价、成本 | DeepInfra 的 USD/1M Token 托管价为输入 0.30、输出 1.20、缓存输入 0.04。Meta 权重自部署成本取决于实际基础设施。Meta 官方直连 API 单价待核。 |
| 使用场景、评测 | 本地代码助手、工具工作流、长文本及多模态分析。厂商报告的 xhigh effort DeepSWE 1.1 为 74.1、Terminal-Bench 4.1-AA 为 34.9、AutomationBench-AA 为 65.0、VideoMME v2 为 66.0。明确使用厂商报告、任务和努力档位；Pairvu 未实测。 |
| 权重与部署 | 权重许可 Apache-2.0，官方发布 BF16、NVFP4、GGUF/INT4 等制品和 DFlash2 草稿头；各推理框架支持、硬件容量及安全使用要求依模型卡和部署文档验证。 |
| 家族与迁移 | 与现有 Muse Wonder 档案关联，保留 Glimmer 1.0 的独立版本边界。迁移前验证权重量化、上下文、工具协议、质量及吞吐。 |
| 最近变更、FAQ、来源 | 2026-12-18 发布，2026-12-20 核价。FAQ 解释本地部署成本、不同制品与第三方托管费率。 |

官方证据

- [Meta 发布说明](https://research.meta.ai/blog/muse-glimmer-1-5) — 发布与定位。
- [Meta 开发者文档](https://dev.meta.ai/docs/muse-glimmer) — 模态、窗口、制品。
- [官方权重模型卡](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B) — 精确型号、权重与许可。
- [Meta 评测](https://dev.meta.ai/models/muse-glimmer) — 厂商报告及测试条件。
- [DeepInfra 价格](https://deepinfra.com/meta-models/Muse-Glimmer-1.5-30B) — 指定托管渠道报价，未执行 API 调用。

影响与独立验收

- 目录、详情、共享价格表、动态比较、现有 Muse Wonder 家族关联和六类任务判断。托管与权重记录保持各自的来源、适用条件和费用口径。
- 核对精确模型 ID、百万 Token 三项费率、上下文和模态；验证自部署费用未知、缓存费率及第三方渠道标签。来源、评测设置、链接和价格计算回归覆盖。无 Pairvu 胜负或推荐排名变更。

## C · Gemini Helium · 上期建议延续

审核 ID 为 `manual-carryover-gemini-helium-v1`。按站长提供的上期状态延续，本轮新增建议统计排除该项。建议保留待确认，候选网址 `/models/gemini-helium`。原上期草稿文件本次未找到，因此此处为补充核验版本。

| 模块 | 当前补核内容 |
|---|---|
| 概览、规格、访问 | Google Gemini Helium，2026-12-18 发布；Gemini Developer API ID `gemini-helium`，1,048,576 Token 共享窗口，通常默认输出限制 65,536；支持配置更高输出且仍受共享窗口约束。文本、图片、音频、视频、文档输入，文本输出。 |
| 托管价格 | Gemini Developer API Standard（USD/1M Token）：输入 1.50、输出 7.50（含思考）、隐式缓存读取 0.075。Batch/Flex 输入 0.75、输出 3.75；Batch 隐式缓存 0.0375。显式缓存未提供支持。免费档和 Google Cloud 地区、账户条件单独展示。 |
| 任务、权重、迁移 | 可作为多模态理解、代码与 Agent 选型候选。需验证具体工作负载、令牌耗用、接口和接入权限。公开权重未核实。其升级与替代关系需按精确 ID、接口和真实使用场景审核。 |
| 状态、变更、FAQ | 发布及当前公开报价核实，独立 API 调用及 Pairvu 评测未执行；输出与共享窗口、不同价格档分开说明。 |

- [Google 发布说明](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/)
- [Gemini API 模型与价格资料](https://aistudio.google.com/docs/models/gemini-helium)
- [Gemini Helium 模型卡](https://deepmind.google/models/model-cards/gemini-helium/)
- [Google Cloud 平台资料](https://docs.cloud.google.com/gemini/platform/models/gemini/helium)

若另行确认收录，验收现价、隐式缓存、思考输出、Batch/Flex 与接入渠道，目录和详情、价格与成本、动态比较、任务及替换关联同步检查。上期状态不重复计为新发现。

## 现有六类任务的建议状态

| 任务 | A GPT-Live-1.2 | B Muse Glimmer 1.5 | C Gemini Helium |
|---|---|---|---|
| Coding | 业务由后端代码模型完成，当前语音模型直接能力待证 | 有厂商编码评测，拟作为试用候选，实际仓库任务待测 | 有待独立仓库测试 |
| Long documents | 上下文和文档处理证据缺失，待证 | 已披露窗口，需验证长文准确性 | 已披露窗口，需验证来源引用和输出预算 |
| Data extraction | 由后端执行的提取效果待证 | 多模态输入可试，字段准确性待测 | 多模态提取候选，真实样本待测 |
| Agent workflows | 已有会话交互及后端委派证据，需验证工作流 | 厂商 Agent 评测及本地部署文档，需验证工具流程 | 需验证当前 API 工具链 |
| Decision workloads | 直接决策能力及证据不足，待证 | 需验证决策任务 | 需验证决策任务 |
| Private deployment | 公开权重未确认，现阶段 API | 可评估本地权重，隔离和硬件条件须验证 | 公开权重未确认，现阶段 API |

上述为面向详情页的适用性判断，每条附待核条件。收录不包含将任一模型自动置入既有任务推荐或对比胜负结论。

## 确认与下一步

本批新增待审建议为 A、B；C 延续上期待审。旧模型本次无已核实的变更草稿。当前生产发布、写入以及草稿采纳均为 0。本手工补查未改变试运行原始状态。

站长可逐项回复确认 A v1、B v1 或 C v1，也可要求补证、暂缓或拒绝。明确确认后重新核对资料，使用最新主产品提交为基线，在独立 Worktree 启动指定范围开发和独立验收，按 GitHub-first 流程发布并进行生产复验。如重要证据变化，重新送审对应版本。试点照既定计划继续执行。
