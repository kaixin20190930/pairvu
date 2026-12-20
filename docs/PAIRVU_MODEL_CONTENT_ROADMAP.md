## 当前计划 · 2026-12-20

**Pairvu 的规划目标为 AI 模型选型与迁移决策平台。** 维持英文、免费、可追溯的公开模型证据库，新增独立迁移验证试点，以具体业务的失败证据、合格成本、延迟和回退条件支持上线决策。[完整 PRD v1.10](product/PAIRVU_PRD_2026-12-18.md)记录客户、竞品、数据要求、交互、商业假设及 PV-01 至 PV-10 的验收约定。本段为当前计划入口，下文历次计划及边界按原日期保留。

### 第五阶段 · 人工按次付费迁移验证试点

[PRD v1.10](product/PAIRVU_PRD_2026-12-18.md#第五阶段-按次付费迁移验证试点) · [试点执行手册](product/PAIRVU_PAID_PILOT_RUNBOOK.md)。2026-12-20 已获一对一对外邀约授权。以手工交付验证需求，首轮报价 199 美元/次，客户确认范围后准备 Stripe 单次发票或付款链接，站长确认后才发送。原免费报告、Switch Check 及成本估算可直接用于试点。先对具备公开迁移或任务成本信号的团队询问真实需求；按去重公司和合格条件记录回复、报价、付款、采纳、复测及人工投入。首轮两周回顾，沿用原商业门槛（10 家合格团队实际看到报价、2 家实付、1 家实际调整决策），复购作为持续服务依赖。本阶段不增加运行功能或公开网址。

**2026-12-20 首批执行记录。** 已筛查 13 条公共候选线索，按工作流与近期需求信号选择 5 家团队分别发送个性化邀请，8 条暂缓或排除。5 封邮件均已在发送记录中读回确认。首轮检查未见回复，实际送达未确认，已完成资格诊断、合格团队正式报价、实付、交付、实际调整决策及复购分别为 0。邀约中展示的试点价格不计正式合格报价。客户范围确认前不创建收款对象。私有台账留存线索证据及邮件记录。12 月 27 日、2027 年 1 月 3 日依次回顾回复与资格、报价及实际交易，沿用原商业验证门槛和运营任务。本阶段已启动真实需求验证，商业门槛尚未通过。

**同日补查。** 一个团队的客服系统已确认收到工单，并通过自动答复提供对齐样本、分场景分析、图结构差异、盲审及合格成本的验证方法。邮件头及自动客服标记均已核实。已在同一工单请求转交负责模型迁移的同事。人工回复、合格团队、正式报价和实付仍为 0。相关方法反馈列为现有交付流程的候选细化依据，等待实际客户场景确认。12 月 27 日与 2027 年 1 月 3 日北京时间 10:00 在当前对话复核私有台账及客户反馈，原运营任务和 GSC 节点不变。

**第五阶段交付细化 · P0 模板已备齐。** 对照 PV-4 已上线能力，当前支持对齐后的 JSON、逐例四格、单一场景、合格成本、尝试时延、硬门槛、回退及匿名汇总。优先补手工评测准备和报告交付，后续才考虑多维分组、分项质量/成本、完整任务等待、单位合格成本门槛和打印报告。客户的方法意见来自自动客服，只作为需求线索；实际任务和样本尚未确认。

| 下一步 | 状态与依赖 |
|---|---|
| P0 手工交付 | [可直接复制填写的模板](product/PAIRVU_PAID_PILOT_RUNBOOK.md#6-p0-delivery-templates)已备齐，包含范围和配置、配对 CSV/尝试表、人工盲审和决策报告。继续原五家客户的资格跟进；真实评测依赖客户确认、授权、样本及付款。 |
| P1 最小 Switch Check 改进 | 待真实客户样本和具体缺口确认，再按其需要择项开发。沿用现有比较页、JSON v1、隐私及决策门槛，不增加公开网址；到时冻结最小验收。 |
| P2 专项扩展 | 图结构评估、原生盲审、运行和持续回归等待专项需求、合格证据及原商业门槛。人工交付继续可用。 |

并行运营任务所批的两张新增模型档案已经生产验收（[发布记录](../operations/evidence/OPS-INTAKE-20261220/release-record.json)），当前公共基线为 33 个型号、75 个规范网址；PV-4 的已归档验收基线 31/73 保留为历史。Switch Check 实现未改动，14 天独立只读运营试点按冻结来源与窗口执行。保持原定时任务、GSC 复查及本对话两次客户回访；本轮无新增开发、测试或发布。

#### 2026-12-20 16:44（北京时间）客户与运营复查

**客户试点。** 已重新核对首批五家团队的五个邀约线程、相关客服工单及退信查询。四家暂无回复，一家有自动工单确认和方法答复，已在原工单请求转交人工负责人；未见后续人工回复或相关退信。五家初始邀约已发送，对另外四家的实际送达仍未知。确认的业务样本、合格团队、正式报价、实付、交付、决策采纳和复购均为 0。结果已记录私有台账。首批邀约仍在等待反馈，保持已排的 12 月 27 日、2027 年 1 月 3 日回访，不重复触达。P0 模板已备齐，P1 依赖真实外部客户的业务样本和明确缺口，P2 保留既定商业条件。

**14 天只读运营试运行。** 独立工作区 O1–O6 已完成本地独立验收；正式试点调度为 ACTIVE，冻结范围 61 个唯一来源、182 个应采集时点（每天 13 个）。读取状态记录确认两次预启动检查均完成、网络采集调用为 0、正式采集 0/182、漏跑 0、已生成自然日日报 0。检查时尚未进入正式采集窗口，首批三个来源于 12 月 21 日 00:00 到期；成功率、检出率及人工审核耗时尚不可计算。独立运营任务已细化日报与即时待审草稿规则，首次完整自然日日报于 12 月 22 日 09:00 汇总 12 月 21 日，2027 年 1 月 4 日 09:00 汇总终期报告，1 月 5 日 00:00 汇总最后满 24 小时指标并结束试点。试点中实际发现及发布仍按独立证据、具体草稿确认和正式发布门槛执行，预启动和历史补库不并入 14 天观测结果。

**下一步。** 由原运营任务按已冻结时间自动采集，12 月 21 日来源周检、12 月 23 日 GSC 复查、12 月 25 日测量窗口截止及 12 月 28 日汇报照常进行。客户回访继续使用已有两次复查提醒。真实范围确认后再准备试点报价和供站长确认的付款材料。此次仅记录复查，没有改变调度、运行代码或生产状态，也未新增开发、测试或发布。

### 第四阶段 · Switch Check 本地用户结果报告

**已上线并独立验收。** 2026-12-20 北京时间 13:41 确认生产提交 `10dc83f`，Cloudflare 版本 `dafdbca4-8a68-429c-b7f1-58c82634d34e`。[本地独立验收](../operations/evidence/PV-4/local-review.json)20 项通过（真实浏览器使用合成文件、筛选、转义、下载、竞态与单侧重置），[生产复验](../operations/evidence/PV-4/prod-review.json)4 项通过，原站点地图逐字节一致。[发布记录](../operations/evidence/PV-4/release-record.json)保存远端核对、版本及验收原件。业务判断依据用户提供的评估和声明，真实质量、身份、全成本和回退需由用户获准验证。第五阶段试点付费与触达须另授权。

[PRD v1.8](product/PAIRVU_PRD_2026-12-18.md#第四阶段-switch-check-用户结果与迁移决策) · [本轮契约及输入格式](../operations/contracts/PV-4.md)。复用既有对比页，一个基线可选、一个候选，用户本地导入 JSON 并按样本、判据和身份对齐。报告展现各层结果、失败、合格费用、时延及预算和回退条件。先支持小型版本化文本结果和原文书脚本适配，虚构模板与真实导入结果分开，脱敏汇总仅供用户主动下载。保留原 31 个型号、73 个公开网址及运营节点。

**操作入口。** [Switch Check](https://pairvu.com/compare#switch-check)。本地下载两个虚构格式模板或选择已有结果文件；支持配对、单侧和预声明场景条件。查看原任务与全部尝试、筛选新增失败/变化/未通过、展开逐例依据，明确预先冻结的质量、费用、时延门槛及身份、独立保留集和回退核对，再生成决策。以同口径已知全成本输入月量、适用比例、固定费和一次性费用，显示条件性净差额与回本期。导出固定字段汇总与匿名编号，保留决策原因、门槛、费用口径、恢复指引及用户主动填入的数值投影，原文件与原文不进入报告导出或站内测量。

### 第三阶段 C · 业务迁移决策报告

**已上线并独立验收。** 2026-12-20 北京时间 13:01:39 确认生产提交 `3efe970`，Cloudflare 版本 `849c43cf-971a-4c7d-abe3-df915b2cc5bb`。[本地独立验收](../operations/evidence/PV-3C/local-review.json)11 项通过，[生产复验](../operations/evidence/PV-3C/prod-review.json)4 项通过，原 73 个规范网址及站点地图逐字节一致。[发布记录](../operations/evidence/PV-3C/release-record.json)保存远端核对、版本及验收原件。报告为既有脱敏业务样例，实际用户的私有结果导入、对齐与报告生成属于第四阶段。

[PRD v1.7](product/PAIRVU_PRD_2026-12-18.md#第三阶段-c-业务迁移决策报告) · [本轮契约](../operations/contracts/PV-3C.md)。沿用原 Writivia 2026-12-18 脱敏聚合、参数增补和决策增补的七组历史预期，在现有比较页展示首份文书反馈报告样例。从保留/暂缓的结论出发，展示预设任务合格、关键错误、四格配对、单次与合格成本、延迟、验证条件、回退步骤和未测范围。私有原始数据、通用导入和模型执行留待后续阶段。原公开网址和运营计划继续沿用。

**本轮样例。** [查看公开迁移报告](https://pairvu.com/compare#migration-report)。同一 12 篇虚构文书对照，GPT-4o mini、Luna 默认、low、none 的原预设合格分别为 8/12、9/12、8/12、8/12，每千预设合格任务的已知 API 费用估算分别约 0.565、0.951、0.652、0.573 美元。三组配对显示默认修复一例、两个降档各新增一例失败。既有离线结果仅支持校准后复测，未获得独立保留集、真实业务全成本、生产状态或安全回退验证。用户自己的结果仍需第四阶段导入。

### 第三阶段 B · 工作量与成本估算

**已上线并独立验收。** 2026-12-20 北京时间 12:32 确认生产提交 `a962e0e`，Cloudflare 版本 `81565a34-9b7b-4127-91d8-bed58fc29d50`。[本地独立验收](../operations/evidence/PV-3B/local-review.json)19 项通过，[生产复验](../operations/evidence/PV-3B/prod-review.json)4 项通过，站点地图与前次文件逐字节相同。[发布记录](../operations/evidence/PV-3B/release-record.json)保存远端核对、版本及验收原件索引。费用结果基于同一账单用量假设，真实合格成本、延迟、质量和迁移回退继续进入阶段 C。

[PRD v1.6](product/PAIRVU_PRD_2026-12-18.md#第三阶段-b-工作量与成本估算) · [本轮契约](../operations/contracts/PV-3B.md)。在现有比较页与价格页复用同一浏览器端计算器，从已有替换或比较组合带入型号，按一类重复文本请求的月量、输入、缓存、计费输出、档位和处理模式估算单次费用、月费以及替换差额。仅对能核实适用计费条件的现行原生文本 API 给出估算，其他目录型号展示限制。原数据、31 个型号、73 个规范网址及运营节点继续沿用。

**本轮覆盖。** 六个 GPT-6 型号的 Standard/Fast/Batch（Luna、Terra 另含 Flex）及 30 分钟、12 小时缓存写入。DeepSeek Flash-1214 按全峰或全谷分别估算。Carbon、Neon 和 Fable 5.2 覆盖标准模式下未缓存输入、缓存读与计费输出，单独缓存写入暂不估算。其余 21 个型号可从选单查看限制原因。原单次 Astra/Sol 工具继续保留。[比较页入口](https://pairvu.com/compare#workload-cost) · [价格页入口](https://pairvu.com/llm-pricing#workload-cost)。

### 第三阶段 A · 公开选型与替换决策

**已上线并独立验收。** 2026-12-20 北京时间 11:53:36 确认生产提交 `472f26c`，Cloudflare 版本 `a05c092f-48c2-4d06-ac03-c62815560764`。以该确认时间作为 v2 观察下限。31 张档案入口、六类任务、替换约束及统计通过[本地独立验收](../operations/evidence/PV-3A/local-review.json)。[生产只读检查](../operations/evidence/PV-3A/prod-review.json)六项通过，73 个规范网址及站点地图内容不变。[发布记录](../operations/evidence/PV-3A/release-record.json)保留远端核对、版本及证据摘要。未向生产注入事件，真实入库量和使用效果留待原观察窗口复核。

**当前范围。** [PRD v1.5](product/PAIRVU_PRD_2026-12-18.md#第三阶段-a-公开替换决策) · [本轮契约](../operations/contracts/PV-3A.md)。从型号、任务或现有流程进入，得到带证据的候选清单和差异说明。后续交付依次为工作量成本估算、业务迁移报告和持续影响报告。以下为现行顺序，旧阶段日期及发布记录保留。

**操作与观察。** 档案通过 `/compare?replacement=<型号标识>#tasks` 带入基线。比较链接只分享型号，窗口、价格限制和故障状态不随链接传递。[独立汇总查询](../scripts/sql/decision-engagement-v2.sql)按页面统计六类任务交互、候选选择、有效动态结果、替换建议展示和官方来源点击。首次观察以生产启用时间为下限。新旧汇总分开使用，同一页面的多次参数导航与一次访问含义不同，不能相加或据此推算迁移成功率。

**实施前能力估算。** 按 2026-12-18 交付范围估算整体 45%。主数据 80%、供应商维护 80%、检索比较 90%、任务初筛 65%、替换调参 25%、经济性 35%、专项准备 20%、私有验证 0%、用户迁移报告 0%、行为反馈 30%、商业持续服务 0%，依次按 15、10、10、10、10、10、10、10、5、5、5 个百分点加权。此估算仅用于排序，不能代替验收、实际采用或工时。上线后按实际能力复盘，不自动上调百分比。

| 阶段 | 交付与投入边界 |
|---|---|
| 已交付 | PV-01/02 纠错、主数据、动态比较、六类任务初筛和资料周检，继续维护 31 个型号和 73 个规范网址 |
| 3A 已交付 | 31 页入口、首次或替换、目标和限制、摘要与无候选处理、动态比较联动、补齐行为汇总。单列投入，保留原 3＋4＋3 预算中的商业试验额度 |
| 3B 已交付 | 10 个有条件的文本 API，按输入、输出、缓存、档位和月量估算差额 |
| 3C 已交付 | 文书反馈脱敏报告样例、七组历史配对复算、合格成本、延迟、关键失败、复测和回退。样例可支持先行商业验证 |
| 4 已交付 | PV-05/06 文本结果本地导入、对齐与报告，单基线可选、单候选、旧格式适配、脱敏报告 |
| 5 试点启动 | PV-07 人工按次试验，一对一触达已授权；付款链接或发票在客户确认后另行核对发出。至少 10 家合格外部团队展示报价，至少 2 家实付且至少 1 家实际调整上线决定才扩大自动化 |
| 6–7 有条件 | 复购或预付至少 2 家后再评估订阅与团队持续回归。扩品类需独立计量、许可、任务样本、验收及维护人 |

保留原定时任务和 GSC 节点。12 月 21 日来源周检、23 日 GSC、25 日原 28 天窗口截止和 28 日汇报均按原计划进行。阶段 A 新信号另列，不回填旧记录，不以访问或点击代替用户最终决定。

### 供应商变更发现与人工审核

**原周检重点复查清单 · 2026-12-18 更新。** 已在「Pairvu 每周内容与来源健康检查」中原地补入下列 15 个恢复来源。北京时间每周一 09:30 执行，下次为 2026-12-21。已读回确认原检查项、时间和 GSC 独立复查均保留。首轮 44/60 为历史，补查后的 59/60 为对照基线。

| 原始来源 | 数量 | 每周按原 URL 匹配 |
|---|---:|---|
| Hugging Face 权重及文件目录 | 12 | [Ergo](https://huggingface.co/Amazon-FMR/Ergo)、[MiniMax-M2.1](https://huggingface.co/MiniMaxAI/MiniMax-M2.1)、[Qwen3-8B](https://huggingface.co/Qwen/Qwen3-8B)、[Qwen3.5-397B-A17B](https://huggingface.co/Qwen/Qwen3.5-397B-A17B)、[Qwen3.8-2.4T-A95B](https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B)、[Qwen3.8-27B](https://huggingface.co/Qwen/Qwen3.8-27B)、[DeepSeek-V3.2](https://huggingface.co/deepseek-ai/DeepSeek-V3.2)、[DeepSeek-V4.1-Flash-1214](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214)、[Kimi-K2.5](https://huggingface.co/moonshotai/Kimi-K2.5)、[NVIDIA-Nemotron-3.5-Decision-8B-BF16](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-BF16)、[NVIDIA-Nemotron-3.5-Decision-8B-NVFP4](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4)、[GLM-5](https://huggingface.co/zai-org/GLM-5/tree/main) |
| Meta 开发者文档 | 2 | [Muse Wonder 档案](https://dev.meta.ai/docs/muse-wonder)、[价格与额度](https://dev.meta.ai/docs/pricing-rate-limits) |
| OpenAI 开发者文档 | 1 | [GPT-6 Luna 档案](https://developers.openai.com/api/docs/models/gpt-6-luna) |

在原有一次完整 `check` 中分别报告各组本次有效读取数及合计成功数 / 15，列明内容变化、再次失败和缺失项。异常附原链接、最近成功时间、错误和补查建议。历史成功记录不能代替本次读取。保留原检查及固定观察窗口，不额外扫描或自动确认资料。

**浏览器人工复核单列。** 每周只读打开 [GLM-5 官方博文](https://z.ai/blog/glm-5)，核对发布日期、正文和评测表，记录复核时间、变化和限制。未能打开则标待人工复核。该项不计入上述 15 项，浏览器可读不能抵消自动读取失败。

**补查结果 · 2026-12-18。** 已发布 `678a8fd5a1916655a9d7b047a017373040f041d2`，Cloudflare 版本 `5a581481-850d-4f39-872f-a03a1f587f32`。本地及生产独立验收通过，原 73 个网址不变。[发布与验收原件](../operations/evidence/PV-WATCH-FIX/release-record.json)。

本次只重读首轮失败的 16 项，恢复 Hugging Face 12 项、Meta 2 项及 GPT-6 Luna 1 项。原 44 条成功记录完整一致。累计 59/60 个来源已建立自动对照，31/31 个型号均有至少一项可用。唯一例外为 GLM-5 博文的自动读取，已用浏览器确认可访问。未自动确认资料或更新公开事实。2026-12-21 原周检按原时间运行，继续单列动态页面人工复核。GSC 复查未变。

**失败来源补查 · 2026-12-18。** [补查契约](../operations/contracts/PV-WATCH-FIX.md)。原周检继续执行完整 `check`。网络恢复后可在原工作目录运行 `pnpm exec tsx scripts/watch-model-sources.ts check --failed`，仅重读上次失败项，再用 `queue` 核对结果。保留成功来源的原始对照、日期及审核决定。未建立对照的来源首次恢复仍需人工核实。

- 本机直连抽查 Hugging Face 的 Qwen3-8B 以及 Meta 的 Muse Wonder 档案和价格页均出现连接重置。使用已启用的系统回环代理后，三个代表页均有可识别的正文。仅这两个域名使用该设置，未启用或不符合要求时走原读取路径。其他域名沿用原路径。GPT-6 Luna 复核时直连已恢复，首轮失败原因无法追溯。
- [GLM-5 官方发布博文](https://z.ai/blog/glm-5)两种网络路径均只返回 596 字节的 HTML 外壳。浏览器可以看到正文、发布日及评测表。保留原链接并按原周检人工复查，不以 HTTP 200、浏览器阅读或另一条 API 文档替代自动对照。

**首轮发布与周检启用记录。** 北京时间 2026-12-18，生产提交 `466bc5dfb789b60969bbb0f7c2ebe8b7cdf9ed0e`，Cloudflare 版本 `570c9479-b992-4741-85d5-fc00932fd3c7`。本地及生产独立验收通过，生产核实版本、任务入口和 73 个规范网址。[发布与验收原件索引](../operations/evidence/PV-WATCH/release-record.json)。检测在原维护工作目录运行，网站不新增后台抓取服务。

**首轮读取。** 31 个型号、42 条复核记录关联 60 个去重来源。44 个建立对照，离线读回一致，30 个型号至少有一个成功来源。余下 16 个包括 Hugging Face 权重来源 12 个、Meta 的 Muse Wonder 档案与价格 2 个、OpenAI 的 GPT-6 Luna 档案和 Z.ai 的 GLM-5 博文各 1 个。Muse Wonder 尚无有效对照。本轮未采纳任何事实变动。2026-12-21 原任务自动重查，仍不可读时需人工补核。已读回确认时间、原检查项和 GSC 任务未变，首次定时运行结果待观察。

[主 PRD](product/PAIRVU_PRD_2026-12-18.md#供应商变更发现与人工审核) · [本轮契约](../operations/contracts/PV-WATCH.md)。沿用原周一北京时间 09:30 的内容与来源健康检查。每周自动检查已有来源，每日重点巡查和重大变化 24 小时内人工核实仍为维护目标。周检无法保证当天发现。原到期检查、14/28 天观察窗口、GSC 复查及公开 URL 全部保留。

1. 在原仓库根目录依次运行 `pnpm exec tsx scripts/review-model-sources.ts` 和 `pnpm exec tsx scripts/watch-model-sources.ts check`。前者列出资料到期与证据缺口，后者读取公开来源并将对照保存在本机 `.pairvu-source-watch/`，不提交该目录。首次成功只建对照。检查返回的待审、未成功和首次观测数量，不能用进程正常退出代替覆盖检查。
2. 随时用 `pnpm exec tsx scripts/watch-model-sources.ts queue` 离线查看。先查停用、转发、资格、计费与七天内到期事项。报告型号、渠道、原文链接、前后片段、发现时间、最后成功时间和待审版本。无法读取的来源手动核对；即便页面未变也要复查已到生效日的政策。
3. 人工对照官方原文和资料库，按下节处理受影响记录。事实变更完成更新、验收及授权发布后，执行 `pnpm exec tsx scripts/watch-model-sources.ts review <版本> applied "证据提交号及采纳说明"`。若确认无关，使用 `review <版本> noise "具体理由"`。版本取自最新队列，理由不得含凭证。命令仅登记判断和更新本地对照，不能代替审核或改动网站。无法确认的变化保留待审，来源失败或版本变化需重新核对。

### 供应商复核与任务覆盖

**已上线并通过独立复验。** 生产提交 `c6cddc9d49510339283d7b559b654fa22dcc51e2`，Cloudflare 版本 `295117a2-3399-493d-9b7a-e1fa2daf0576`。本地核对 186 个任务判断与 42 条复核记录，Chrome 实测从展开列表替换候选并进入五模型对比。北京时间 2026-12-18 16:18:12 至 16:18:25 完成生产复验，7 个只读请求均通过，原 73 个网址和 GSC 复查保持不变。[按任务选型](https://pairvu.com/compare#tasks) · [发布与验收原件索引](../operations/evidence/PV-SOURCES/release-record.json)。

[本轮契约](../operations/contracts/PV-SOURCES.md) · [主 PRD](product/PAIRVU_PRD_2026-12-18.md#供应商复核与任务证据)。沿用 PV-02、PV-03 公开初筛和原有预算。基线 `4057da3` 中 13 个型号出现在至少一个任务的编辑清单，17 个型号未标明已核实的生命周期，两组有重叠。此次按渠道复核，不把所有型号改成可推荐。目录和模型组合保留原网址，不新增定时任务、模型调用、采集服务或收费。

**维护入口。** 在仓库执行 `pnpm exec tsx scripts/review-model-sources.ts`，可追加 `YYYY-MM-DD` 查看该日的复核队列。日期按北京时间解释，仅把现有记录与指定日期比较。命令按研发方归集托管渠道、权重、原文链接和复查状态，并列出六类任务的覆盖缺口。它只读本地资料，不访问厂商、不写回数据。指定日期不构成历史快照。

1. 每日优先核对重点渠道的更新日志、下线与费率公告。重大变化以 24 小时内人工核实为目标。原周一 09:30 内容复查优先查到期项及限制项，下次复查目标为 2026-12-21。普通规格按月复核。原 GSC 周报与观察窗口不变。
2. 打开清单里的官方依据核对具体型号和渠道。变更事实时更新[主数据](../lib/models/catalog.ts)或其引用的数据文件，在[供应商复核记录](../lib/models/supplier-reviews.ts)逐型号更新核验范围、日期、状态及下次复查日。不得改动旧批次的公共日期来替代逐条核验。
3. 只有任务依据变化才改[任务匹配](../lib/models/task-choices.ts)。复查名义窗口与实际端点、预览与正式、原币与美元、托管与权重是否混用。新证据未确认前保留历史并暂停相关推荐。发现冲突时记录双方链接和日期。
4. 再读清单，核对缺口、每类数量差异及受影响视图。零缺口表示有记录，仍须跟进待核项。每次生产变更沿用独立验收及 GitHub 优先的发布门禁。

**2026-12-18 覆盖基线。** 31 条托管渠道复核中，20 条有当前依据，8 条保留待核或准入限制，3 条为历史、弃用或转发。11 条权重发布记录另计。28 个型号有针对具体任务的说明，另外 3 个历史型号显示排除原因。原生命周期未核实的 17 个减少到 4 个。初筛按空白基线、无额外限制计算，同一型号可出现在不同任务。

| 任务 | 可评估 | 待核 | 排除 |
|---|---:|---:|---:|
| 编程 | 11 | 15 | 5 |
| 长文档 | 19 | 7 | 5 |
| 提取 | 10 | 16 | 5 |
| Agent | 12 | 14 | 5 |
| 结构化决策 | 1 | 1 | 29 |
| 私有部署 | 10 | 0 | 21 |

**2026-12-18 供应商复核。** 复用当天 PV-01/02 逐卡核查及原资料，补查各渠道与任务适配所需的官方说明。表内合计 31 个型号，数字按研发方去重，托管方单列在依据里。限公开文档，未登录供应商账号、下载权重或验证实际调用资格。

| 研发方及型号数 | 本轮依据和判断 |
|---|---|
| OpenAI · 7 | 核对 [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)、[Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra)、[6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra)、[6.2 Astra](https://developers.openai.com/api/docs/models/gpt-6.2-astra)、[6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol)、[6 Astra](https://developers.openai.com/api/docs/models/gpt-6-astra)、[5.2](https://developers.openai.com/api/docs/models/gpt-5.2) 型号页的 Standard 报价及窗口。账号资格另核，5.2 欧盟特定服务档的限制保留。 |
| Anthropic · 5 | [状态表](https://platform.claude.com/docs/en/about-claude/model-deprecations)列 Fable 5.2 及 Opus、Sonnet、Haiku 5.5 为 Active。Opus 4.5 已弃用，有报价也不作为新候选。保留 [Haiku](https://platform.claude.com/docs/en/models/haiku-5-5/overview) 长提示分档。 |
| Google · 5 | [Neon](https://aistudio.google.com/docs/models/gemini-4-neon)、[Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) 按付费渠道处理。[下线公告](https://aistudio.google.com/docs/deprecations)确认 Argon 转发，3.1 Pro Preview 保持预览。[Decision 2](https://aistudio.google.com/docs/pricing#gemini-decision-2) 按决策输入计费。 |
| Alibaba · 5 | 3.8 两款和 3.5-397B 按[北京托管报价](https://help.aliyun.com/en/model-studio/model-pricing)。[3-8B](https://help.aliyun.com/en/model-studio/model-deployment-token) 仅核到定制部署的对应费率。另有已退役的 [Qwen4-Max-Preview](https://help.aliyun.com/en/model-studio/qwen4-max)，旧请求转发，不独立推荐。 |
| DeepSeek · 2 | [当前价目](https://api-docs.deepseek.com/quick_start/pricing/)列 Flash-1214 峰谷价。旧 V3.2 无已确认的精确托管价，[模型权重](https://huggingface.co/deepseek-ai/DeepSeek-V3.2)另查。 |
| NVIDIA · 1 | [NVIDIA 模型卡](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4)和 [DeepInfra 托管](https://deepinfra.com/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4)分开，决策输入单价不用于自托管推算。 |
| Amazon · 1 | [Ergo](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) 的 Global 与 US 跨区报价分列，权重许可单独检查。 |
| Microsoft · 1 | [MAI Code 2 Flash](https://microsoft.ai/news/introducing-mai-code-2-and-mai-code-2-flash/) 在 Copilot 和 Foundry 有不同的准入条件，不互套报价。 |
| Meta · 1 | [Muse Wonder](https://dev.meta.ai/docs/muse-wonder) 按[预览](https://dev.meta.ai/docs/overview)和 [Standard 计费](https://dev.meta.ai/docs/pricing-rate-limits)核对。 |
| Z.ai · 1 | [GLM-5](https://docs.z.ai/guides/llm/glm-5) 核对编程与 Agent 定位、[费率](https://docs.z.ai/guides/overview/pricing)和[权重文件](https://huggingface.co/zai-org/GLM-5/tree/main)。 |
| Moonshot AI · 1 | [Kimi K2.5 权重](https://huggingface.co/moonshotai/Kimi-K2.5)与国际 API 分开，保留新用户限制和计划退役提示。 |
| MiniMax · 1 | [现价表](https://platform.minimax.io/docs/pricing/overview)未确认 M2.1 的当前托管报价，保留[权重卡](https://huggingface.co/MiniMaxAI/MiniMax-M2.1)。 |

**需要按时回看的公告。** 下列时间均沿用供应商口径。维护者在原有内容复查中核对变化，不提前覆盖现行数字。

| 时间 | 渠道与动作 |
|---|---|
| 2026 年 12 月底前 | [Kimi 国际 API](https://platform.kimi.ai/docs/pricing/chat)计划退役 K2 系列，尚无精确停服时刻。核对新老账号和实际公告。 |
| 2027-01-11 | [OpenAI](https://developers.openai.com/api/docs/deprecations) 复核 GPT-5.2 欧盟数据驻留 Fast 与 Priority，Standard 分开。 |
| 2027-01-12 | [Gemini API 缓存政策](https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes)影响 Carbon 与 Neon。届时写入按该档基础输入价 1.25 倍，读取仍为 0.05 倍，可关闭写入。Batch 暂不变。 |
| 2027-01-22 | [Anthropic](https://platform.claude.com/docs/en/about-claude/model-deprecations) 复查 Opus 4.5 退役及别名。 |
| 2027-03-01 | [OpenAI](https://developers.openai.com/api/docs/pricing) 太平洋时间 2 月 28 日结束 6.2 Astra、Sol 的 Ultrafast 促销，复核新倍率。 |
| 2027-05-17 | [GitHub Copilot](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing) 复核 MAI Code 2 Flash 促销结束后的费率，不能套用到 Foundry。 |

### 第二阶段 C

**C 已上线并通过独立复验。** 生产提交 `89fd82ec94778be5a7b26330d57f8598d9789a06`，Cloudflare 版本 `af85bb7e-d61d-4925-ba63-fb3279e3a2a3`。本地完成六类任务与约束检查，Chrome 实测从 Agent 工作流筛选到双模型对比。北京时间 2026-12-18 15:42:55 至 15:43:35 完成线上复验，6 个只读请求均通过，原 73 个网址和 GSC 复查保持不变。[按任务选型](https://pairvu.com/compare#tasks) · [发布与验收原件索引](../operations/evidence/PV-C/release-record.json)。

[阶段 C 契约](../operations/contracts/PV-C.md)覆盖 PV-03 的公开任务初筛。复用首页、模型目录与对比页，按编码、长文档、提取、Agent、结构化决策、私有部署展示候选。按窗口、输入报价、可下载权重核对硬条件，显示保留现用型号、优先评估、替代、待核或排除的理由，允许进入现有动态对比。暂不实现完整迁移验证、收费、模型调用、采集或通知。

### 第二阶段 A、B

**A、B 已上线并通过独立复验。** 生产提交 `6635235cf7c0496825c292c1e3d4956699d56474`，Cloudflare 版本 `4c1a2db5-5b62-43e0-bad4-062db281b619`。本地完成 31 张模型卡核对和 Chrome 跨筛选多选、编辑及差异视图操作。北京时间 2026-12-18 14:52:36 至 14:52:48 完成生产复验，站点地图保留 73 个唯一网址。原 GSC 复查不变。[发布与验收原件索引](../operations/evidence/PV-AB/release-record.json)。

[产品架构与验收约定](product/PAIRVU_PRD_2026-12-18.md) · [A、B 契约](../operations/contracts/PV-AB.md)。本段更新开发顺序，前版试点数据、验收口径与投入门槛继续有效。

| 先后 | 用户能完成的事 | 交付与边界 |
|---|---|---|
| A　主数据 | 分清研发方、家族、型号、版本、供应渠道和实际调用身份 | 覆盖现有 31 张卡，用稳定引用复用价格、来源、路由与生命周期。按渠道保留未知和历史，不造固定快照。 |
| B　动态比较 | 在目录跨筛选多选，或直接在比较页选择 2–5 个型号，查看差异、摘要和证据 | 保留旧双参数、精选页和 73 个 sitemap 网址。参数链接可分享且 noindex，拦截同路由，混合任务不作成本排名。 |
| C　任务选型 | 按任务和不可损失条件选择候选 | 复用主数据、已有任务指导与比较链接。只给有证据的评估建议，关键条件未核不放量。 |
| 专项验证与扩展 | 用自己的业务结果决定保留、降档、换版本或换渠道 | Switch Check 沿用 PV-03 至 06 的业务要求，另评预算。后续再考虑关系图谱、自动采集、通知与更多制品。PV-07 至 10 商业门槛保留。 |

当前不启用模型执行、托管密钥、付费、对外触达、自动切流或新运营任务。继续原 GSC 周报与观察窗口。后续衡量维护一条事实需要的修改位置、型号覆盖与过期、选中至比较完成和证据查看，尚未新增统计。

### 第一阶段 PV-01/02 · 2026-12-18 官方资料复核

**已上线并通过独立复验。** 生产提交 `ba5df423f031e98cb9b9455ece39d27481326bad`，Cloudflare 版本 `9b179aaf-2268-4456-827f-d21c08e1683c`。北京时间 2026-12-18 14:08:16 至 14:08:44 完成线上复验。本地 11 个、上线后 9 个只读请求均通过，站点地图保留 73 个唯一网址。[发布与验收原件索引](../operations/evidence/PV-01-02/release-record.json)。

按[第一阶段契约](../operations/contracts/PV-01-02.md)执行。核对的是厂商公布的政策与报价，未请求模型、验证个人权限或读取账单。继续原 GSC 复查及测量窗口，不新增 URL，保留历史搜索入口。PV-03 以后的试点未启动。

**PV-01**　[Google 下线公告](https://aistudio.google.com/docs/deprecations#gemini-4-models)与[迁移指南](https://aistudio.google.com/docs/whats-new-gemini-4-carbon#migrate-from-gemini-4-argon)确认，2026-12-15 起 Gemini Developer API 旧项目请求 `gemini-4-argon` 转到 `gemini-4-carbon`，账单使用 Carbon SKU。新项目不能调用 Argon，AI Studio 不再可选。项目资格未知时不保证可用。此前的 Argon 结果可作非同期参照，当前两 ID 不能构成独立 A/B。[Cloud 独立版本表](https://docs.cloud.google.com/gemini/platform/models/gemini/4-argon)列 GA 2026-10-13，退役不早于 2027-10-13，不能套用 Developer API 政策。

[Carbon Standard](https://aistudio.google.com/docs/pricing#gemini-4-carbon) 每百万普通输入、隐式缓存命中、含思考输出分别为 USD 4、0.20、20。Argon 原价只作历史，11 月底前含 11/30 为 2、0.10、10，12/01 至 12/14 为 4、0.20、20。复杂任务可能多用思考 token。变更覆盖两张档案、历史对比、价格与目录、首页和榜单共用表、选择器、相关建议与索引。费用计算器仅覆盖 GPT-6.3 Astra 与 GPT-6.2 Sol，未接入 Argon。

**PV-02**　基线 `321d2e1` 有 31 张模型卡，按页头采用的最晚来源日不晚于 2026-11-18 筛出 17 张，Argon 另计。以下复核日均为 2026-12-18。金额为每百万输入/输出 token，默认美元。只更新有变更依据的字段，保留历史采集日，核对日期不替代政策生效日。

| 旧卡及官方依据 | 原页日期 | 复核结果与处理 |
|---|---|---|
| [Claude Opus 4.5](https://platform.claude.com/docs/en/about-claude/model-deprecations) | 11-12 | 原卡缺生命周期。Claude API 的日期版和无日期别名自 11-23 弃用，计划 2027-01-22 退役，建议迁至 Opus 5.5。[标准价](https://platform.claude.com/docs/en/about-claude/pricing) 5/25 仍列出。修正档案、目录与涉及它的对比提示。 |
| [GPT-5.2](https://developers.openai.com/api/docs/models/gpt-5.2) | 11-12 | 原卡只标可用。[11-18 公告](https://developers.openai.com/api/docs/deprecations)限定欧盟数据驻留的 Fast 和 Priority 于 2027-01-11 结束。补档案与目录状态，Standard 1.75/14 不受该公告影响。 |
| [Kimi K2.5](https://platform.kimi.ai/docs/pricing/chat) | 11-16 | Kimi 国际 API 自 10-31 限新注册用户，计划 12 月底退役，保留既有用户条件。确切停用时刻与该版本现价未确认。 |
| [DeepSeek-V3.2](https://api-docs.deepseek.com/quick_start/pricing/) | 11-16 | 当期表列 V4.1 Flash 和 V4 Pro。[旧调用名已变更映射](https://api-docs.deepseek.com/updates/)，V3.2 精确托管渠道与现价仍未知。 |
| [MiniMax M2.1](https://platform.minimax.io/docs/pricing/overview) | 11-16 | [型号目录](https://platform.minimax.io/docs/guides/models-intro)和报价未确认该精确托管版本，保留未知，不能从缺项断言已停用。 |
| [GPT-6.2 Astra](https://developers.openai.com/api/docs/models/gpt-6.2-astra) | 11-18 | OpenAI Standard 短上下文 8/40，保留。 |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | 11-18 | 同渠道 2/10，保留。 |
| [GPT-6 Astra](https://developers.openai.com/api/docs/models/gpt-6-astra) | 11-18 | 同渠道 10/50，以上三款均在输入超过 272K 时整次输入及缓存费率翻倍、输出乘 1.5。 |
| [Gemini 3.1 Pro Preview](https://aistudio.google.com/docs/pricing#gemini-3.1-pro-preview) | 11-16 | Gemini API Standard 按提示 ≤200K 或更长为 2/12、4/18。[下线表](https://aistudio.google.com/docs/deprecations)未列关停日期，保留 Preview。 |
| [Claude Sonnet 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 11-15 | Claude API 标准 2/10，[状态](https://platform.claude.com/docs/en/about-claude/model-deprecations)为 Active。 |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 11-16 | Claude API Active，提示 ≤100K 为 0.10/0.50，更长为 0.50/2.50。 |
| [Muse Wonder](https://dev.meta.ai/docs/muse-wonder) | 11-15 | Meta [预览](https://dev.meta.ai/docs/overview)，API 仅 Standard，韩国除外，[价格](https://dev.meta.ai/docs/pricing-rate-limits) 4/20。 |
| [GLM-5](https://docs.z.ai/guides/overview/pricing) | 11-12 | Z.ai 国际 Model API 1/3.2，缓存输入 0.2，保留。 |
| [Qwen3-8B](https://help.aliyun.com/en/model-studio/model-deployment-token) | 11-16 | 北京 LoRA 定制部署非思考 CNY 0.5/2，仅限该条件，不作基础模型通价。 |
| [Qwen3.8-27B](https://help.aliyun.com/en/model-studio/model-pricing) | 11-12 | 北京托管输入至 1M，CNY 3/12，保留。 |
| [Qwen3.8-2.4T-A95B](https://help.aliyun.com/en/model-studio/model-pricing) | 11-12 | 北京托管输入至 1M，CNY 12/36，保留。 |
| [Qwen3.5-397B-A17B](https://help.aliyun.com/en/model-studio/model-pricing) | 11-16 | 北京托管输入至 128K 为 CNY 1.2/7.2，超过 128K 至 256K 为 3/18，保留。 |

目录只在浏览器内按现有型号、厂商、已知 ID 与别名查找。未匹配时可自行保存缺口，站点不接收查询内容。后续复核优先看 K2 正式停用通知、GPT-5.2 区域档位与 Opus 4.5 退役是否落实。

### v1.3 业务决策与交付验收增补 · 仅后续规划

[完整增补与七组验收预期](product/PAIRVU_DECISION_PRD_2026-12-18.md)合并到原单元。沿用 v1.2 配置与计费口径、3＋4＋3 开发日、现有 GSC 和测量窗口。只记录原分析任务的脱敏结果，不新增任务、模型调用、收费或发布。

| 原单元 | 纳入原范围的决策条件 |
|---|---|
| PV-03/04 | 区分首次选型、调参、换版本与换渠道，固定权重和交付底线。先做 Writivia 部分切题与语义反例，再复用 AI Best Tool 的官网抽取及标注双口径。 |
| PV-05/06 | 区分请求、交付、业务通过和授权，按任务列双方通过、修复、新增失败及双方失败，保留单侧缺失与追加尝试。先展示反例、保留或仅辅助的理由，再按请求、原任务、合格交付列成本及回退。A、B 优先，后续验证先做文本，预算不足用手工附表。 |
| PV-07 | 沿用按次报价和外部付款门槛，报告给出一个最小修复或复测。未改变部署的保留结论只记反馈，内部案例不计客户。 |
| PV-10 | MossImage 同渠道八图只验证报告边界。关键项 3/4 对 4/4，严格无卡片时 3/4 对 3/4，保留 SFT。独立容灾未证实。取得真实询单、样本权利、独立评审和交付成本依据后才评估图片专项，暂不扩展视频与音乐。 |

### v1.2 参数优化与业务回归增补

已纳入[完整参数优化PRD v1.2](product/PAIRVU_CONFIG_PRD_2026-12-18.md)，与[主PRD](product/PAIRVU_PRD_2026-12-18.md)双向引用。PV-01/02纠错优先不变。PV-03至06复用既有对比、计算器和本地导入，增加同一模型不同有效参数对照、规则/人工基线、语义反例、可归因试验、成本与分层决策。没有现用模型时记录首次选型或规则增强，不虚构迁移收益。相同路由同配置继续拦截，不生成参数组合SEO页。

原分析任务补交Luna默认、low、none各12例单次运行，默认按文档推断medium且未存回显，low/none追加24请求成功且强度回显一致。通过数9/12、8/12、8/12，两档在同一篇部分切题长稿产生关键回归。none还出现逐字引文正确但建议不被全文支持的诊断，不能将自动匹配当成独立评审。当前保留默认作参照，暂不全量降档；先复核标签、提示及证据一致性，再用盲审和保留集独立验证。跨模型12对结果与首轮401停批均保留。

| 原单元 | 增补范围与验收约束 |
|---|---|
| PV-03a | 配置档案记录未传、显式传、响应确认、官方默认及未知，按模型/API/渠道/日期判断支持情况。 |
| PV-04a | 固定样本和保留集、原判据、处理器、单变量及难度分层，多因素不归因于单参数。规则基线区分自动覆盖、转人工、误放与误拦。 |
| PV-05a/b | 批前预算与版本/强度检查，逐次尝试记账、可暂停续跑。请求、应用有效、任务合格分母分开，增加语义支持、结论一致性及新增关键失败。 |
| PV-06a/b | 普通输入/缓存写读/输出含推理分开核算，披露绝对节约、尾延迟和人工开销。先质量门槛，再速度成本，支持保持原配置。事后模拟不得作为独立验证。 |

默认/low/none的12例估算费用为$0.0085559/$0.0052174/$0.0045859，P50为11.240/6.269/4.608秒，P95为21.201/9.750/5.946秒。最近秩在12例时P95取最大值，包含代理和网络。按当前用量每万次降档约省$2.78或$3.31，费用均为估算。三档各7,304普通输入＋3,704个30分钟缓存写入，读取0；推理已在输出中。事后“个人陈述默认、其余low”拼接9/12、约省17.6%，P95仍21.201秒，必须标为假设，等待新样本独立验证。

预算仍为3＋4＋3个开发日。第1至7天优先纠错；第8至21天在原4日内优先 A、B，单参数回放与反例验收后置；第22至45天原3日覆盖一个候选配置或型号的按次试验。后续自动化投入仍依赖外部实付、采纳和复购。AI Best Tool第二试点已接收脱敏结论，状态见下段，后续仍由原分析任务补齐证据，不重复派工。本次未变更运行配置、定时任务、正式CLI槽或发布授权。

### 第二试点状态 · AI Best Tool离线证据提取

原分析任务于2026-12-18补交结果，完整分项及验收见[参数增补第8节](product/PAIRVU_CONFIG_PRD_2026-12-18.md#8-ai-best-tool第二试点证据与验收补充)。原项目未核实到在线LLM，以原仓库extractProductEvidence规则为基线，属于首次选型与替换部分人工整理。本开发任务未复跑，未证实人工省时或生产收益。

输入为定向16页及不同站点8页，每页一个指定套餐，另6条合成测试；四配置120主请求＋2次独立追加。模型只看清洗后前1,500字符，规则看完整HTML，不能推算端到端线上错误率。Lindy按活跃用户收费的官网注释揭示首轮人工标注遗漏，原口径与纠正口径分别保留。

| 指标 | Luna none / low / medium / Terra low |
|---|---|
| 24真实页原严格通过 | 14/24、18/24、18/24、24/24 |
| 纠正标注后通过 | 15/24、17/24、19/24、23/24 |
| 首16页纠正后通过 | 8/16、9/16、12/16、15/16 |
| 后8页预先冻结标签通过 | 7/8、8/8、7/8、8/8；Lindy在首16页，修正不影响后8页 |
| P50 / P95秒 | 1.053/2.399、1.723/3.923、2.259/5.256、2.272/3.654 |
| 标准API估算每千次美元 | 0.107、0.144、0.222、1.121 |
| 24真实页每千件通过估算美元 | 0.171、0.203、0.280、1.170，按纠正后通过分母 |

2026-12-18四配置并发轮换提交，每页每配置1次；延迟统计为每配置24个真实页全部响应，含medium两条截断，从本机发起HTTP至读取响应体，最近秩P50/P95取第12/23条。标准短上下文Luna输入/输出每百万$0.10/$0.50，Terra为$1/$5，无缓存读写，含推理不重复计入。分析任务本地离线复算120次主体$0.0445527，追加两次$0.0005161，总$0.0450688，非账单。

6条合成每档全过单列。medium两条HTTP 200因700输出上限incomplete，1,600上限的两次追加通过不改主分母。作为补救流程合并可交付21/24，计原失败和复测费用、按原24个真实任务估算每千尝试任务约$0.243；主批次仍19/24，不等价全量高上限试验，也不是每千合格成本。规则同名价格候选的4页金额币符匹配、9风险、10未提取、1多值，只描述规则字段覆盖；不能与模型全字段严格通过率直接排名。

Terra low可列为辅助提取候选，其纠正后唯一失败是Lindy按人条件遗漏，保留规则、独立QA和人工审批。PV-03至06新增标注修订双口径、文本截断及输出上限、追加调用分账、规则字段覆盖、回退和人工成本验收。未知工时不计为零，不能宣称节约人工。分项统计已补清，后续仍依赖原分析任务补交独立样本证据，原3＋4＋3排期、PV-01/02优先、GSC及旧任务均保持，不给AI Best Tool另派开发或自动启用收款发布。

### 当前产品边界

- 公开比较站继续使用已有模型资料、精确渠道、版本、价格与来源。免费证据库不加付费墙，不造综合分，参数组合保持 noindex，不批量生成薄页面。
- 迁移验证试点围绕一个现有流程、一个候选配置或型号、事先固定的规则和样本，先做本地导入与可检查的报告。Writivia 真实离线验证由原分析任务另行完成，本开发任务接收脱敏结论，不重复执行或派工。模拟原型仅为交互输入。
- 按次199美元、每项目每月39美元均为商业实验假设。实际收款、退款、客户触达、通知、模型调用、数据上传和生产发布按相应单元及明确授权执行。本轮仅在已发布的 A、B 上增加 C 的公开任务初筛，不启用收费、发信或流量切换。
- 下文旧“只做公开出版物”“不做工具/付费”等边界对历史阶段继续有效；对未来规划，由本版明确的迁移验证试点范围更新。API转售、自动代理切流、通用观测平台与付费影响排序继续排除。

### 首轮10个开发日预算与阶段门槛

以下按获准启动后的相对时间排期，开发日为投入上限，与日历等待时间分别记录。第一阶段与第二阶段 A、B 已完成，本轮为第二阶段 C。PV编号不占用正式CLI槽，不修改原单元或重新派发已上线页面。

| 阶段 | 需求及交付 | 开发投入上限 | 验收与投入决策 |
|---|---|---:|---|
| 第1至7天 | PV-01/02先复核Argon的Gemini Developer API路由变化，修正受影响旧卡、对比、选择器、计算器和相关推荐；核查17张旧卡的渠道、生效日、费用和待查字段 | 3日 | 同一渠道事实跨页一致，历史价格不进入当前推荐，相同真实路由不能误作A/B；逐卡有复核结果或明确待查项。先完成事实纠错，试点不阻塞该阶段。 |
| 第8至21天 | 主数据 A、动态比较 B、公开任务初筛 C | 4日 | 固定候选独立核对身份、渠道、选中流程和历史 URL。验证推荐理由、证据缺口和硬条件冲突。私有样本验证另评。 |
| 第22至45天 | PV-07 依赖可交付样例和另行授权。固定范围按次试验，先展示样例和真实报价；针对至少10家合格外部团队记录展示、报价与结果。报价和触达在获相应授权后执行 | 3日 | 至少2家独立外部实付，且至少1家据此调整上线决定，才追加自动化投入。1家先复用交付；0家或触达不足均不扩大通用平台开发，分别记录失败原因。 |
| 第46至90天 | PV-08/09按实际反复需求考虑影响提醒、回归与团队能力；PV-10按有证据的求购线索逐类扩展 | 条件投入，另定预算 | 先满足外部付款与采纳门槛；至少2家再次实付或预付下一周期后再做订阅。新品类另需计费口径、许可、任务样本、验收及维护人。 |

每个实施单元另行冻结允许文件、证据来源、最小反例和独立验收标准，沿用一名总控、一名开发和独立验收及GitHub-first发布门禁。当前正式槽 `JRN-04-FIX` 保持 `RELEASE_READY`，不改锁、不改正式状态、不新增运行单元。

### 现有观察与交接

原GSC、内容核查和历史批次全部保留，12月17日决策模型三页的未识别、无抓取、未收录及效果零值仍见下段，不能被新PRD推翻。本站原28天测量窗口仍于 **2026-12-25 21:17:32 北京时间** 截止，由原 **12月28日09:30** 内容复查报告，采用既有半开区间，不重置。原GSC周报继续原周期，下一次为 **12月23日10:00**。本次没有编辑或新建定时任务。

原站内事件和新商业试验分别统计，内部样例不计外部付费。完整PRD将私有报表、其他项目代码和样本引用转为独立说明与交接依赖，仓库不复制原始导出、样本或用户绝对路径。

**Writivia试点当前已完成同配置12对真实验证，可进入校准和扩大样本，暂不全量切换。** 原分析任务于2026-12-18补交凭证恢复后的结果，原12篇虚构文书开启上下文，模型名以外请求指纹一致。24请求均HTTP 200，两侧各12/12可解析，无重试。API返回 `gpt-4o-mini-2024-07-18` 与 `gpt-6-luna`，Luna尚未确认为固定日期快照。本开发任务未复跑，也未验证生产密钥或执行迁移。

| 试点指标 | 基线 → Luna | 当前判断 |
|---|---|---|
| 原预设判据通过 | 8/12 → 9/12 | 1改善、0新增失败。3个共同不符均为人工部分切题而模型偏题，先校准核心动作边界。 |
| 原始引文逐字匹配 | 98/103 → 105/105 | 过滤后98/98 → 105/105另列，保留原始不匹配。 |
| 满足3重点与5至12行评数量 | 7/12 → 12/12 | 新增诊断，保留原预设分母。 |
| 请求耗时P50 / P95 | 6.146 / 8.234秒 → 11.240 / 21.201秒 | 本次12例下采用的P95为最大值，不能外推生产尾延迟。 |
| 12例费用估算 / 每千件预设合格任务 | $0.0045174 / 约$0.565 → $0.0085559 / 约$0.951 | 按实际用量及报告采用的标准短上下文价格，含3,704个30分钟缓存写入token，非账单及全交付成本。 |

Luna默认推理7,432已计入输出14,725 token，补充摘要确认7,304普通输入、3,704个30分钟缓存写入和0读取，费用不得重复计算。PV-05/06验收新增请求、应用有效结果、任务合格三层，以及过滤前后引文、数量、缓存写入、推理计费和评分尺度的分项报告，保留原判据。完整数据与限制见[PRD的真实验证结果](product/PAIRVU_PRD_2026-12-18.md#pv-0506-真实验证结果--2026-12-18)。这些结果不能表述为生产迁移完成或真实用户收益。

首轮两侧对同一偏题样本均返回HTTP 401 `expired_secret_key`、其余11对停批、真实配对0/12保留为历史批次，未计入上述成功批次的质量分母。离线请求对齐与评分完整性结果继续保留。PV-05批前单例鉴权和响应版本检查、错误分类、401停批与显示未执行数量要求保持，运行错误不进入质量分母，凭证、原稿和外部样本不入库。

下一步先准备PV-01/02的官方渠道证据和实施范围；原分析任务继续校准共同不符的标签/提示边界，扩大样本并核对质量、延迟和版本稳定性。本次不自动复测、开发、收费或发布。原3＋4＋3个开发日排期、GSC及测量窗口不变，后续投入依赖相应阶段验收和付款证据。

## 决策模型三页 GSC 提交后复查 · 2026-12-17

本次通过浏览器在 `sc-domain:pairvu.com` 逐页重新读取网址检查及精确 URL 筛选的效果报表。三页仍未被 Google 识别，无抓取记录，已收录 0/3。保留上轮三次优先抓取队列成功回执为历史记录，未重复提交。

| 页面 | Google 发现状态 | 上次抓取 | 收录 | 近24小时展示 | 点击 | 查询词 |
|---|---|---|---|---:|---:|---|
| `/models/gemini-decision-2` | Google 无法识别此网址 | 不适用 | 未收录 | 0 | 0 | 无数据 |
| `/models/nemotron-3-5-decision` | Google 无法识别此网址 | 不适用 | 未收录 | 0 | 0 | 无数据 |
| `/compare/gemini-decision-2-vs-nemotron-3-5-decision` | Google 无法识别此网址 | 不适用 | 未收录 | 0 | 0 | 无数据 |

三页均未检测到引荐站点地图和引荐来源网页，用户代理、抓取/索引许可和双方 canonical 均不适用。上述状态表示 GSC 当前没有识别和抓取记录，不能据此认定线上 sitemap 缺页，也没有取得首次发现时间。

效果报表使用网页搜索、每页精确 URL 和最近24小时筛选，界面日期范围为2026年12月16日至17日，显示约三小时前更新。具体小时截止及界面时区未核实。零值是本次可见报表结果，不能解释为实时没有访问或完整上线后24小时的表现。查询表无可见行，查询词对应页面和竞争情况尚无法判断。零曝光时界面的平均排名0不作为有效排名。此前12月16日周报中其它窗口及批次的缺项仍未补齐。

本次只更新现有文档和原 `pairvu-gsc` 复查任务，保留原检查项、历史基线、运行时间及目标对话。下次仍为2026年12月23日10:00北京时间，继续比较三页发现、抓取、收录变化与查询词归属，延续上线后7、14、28天完整可用窗口的效果观察，依赖Google数据更新和有效登录会话。没有新增任务、请求索引、提交站点地图、实时URL测试、开发、测试或生产发布。

原任务追加完整段落因系统10,000 token上限被拒绝，未改变任务；改为精简基线与本段文档引用后成功。回读确认原18,816字提示完整保留，新提示19,058字，摘要 `d616abc78c0c9bc111ec4c8be21e0bcb74e55a93d6ebaf1496eee44ecab67b65`。任务ID、名称、ACTIVE、heartbeat、创建时间、目标对话和每周三10:00计划均未改变。

## 决策模型与应用使用条件 · 2026-12-17

本轮 [PIVOT-24](../operations/contracts/PIVOT-24.md) 在原 70 个规范网址上只增加 3 个，目标为 73 个规范网址，其中 31 张模型档案，30 张独立对比页（含原三方对比）。首页和目录只承接现有数据。应用、运行模式和同一模型的不同精度不单独建档。参数对比继续 noindex。发布日期、本站首发、来源核对日、Google 抓取日分别记录。

| 新增 URL | 搜索意图与决策依据 |
|---|---|
| [Gemini Decision 2](https://pairvu.com/models/gemini-decision-2) | 型号、Decisions API、输入限制、多模态和标准报价。共享输入按单次请求计一次，每个问题的 token 另计。 |
| [NVIDIA Nemotron 3.5 Decision](https://pairvu.com/models/nemotron-3-5-decision) | 8B 权重、许可证、硬件及托管报价。BF16、NVFP4 共用档案，权重体积与运行显存分开解释。 |
| [Gemini Decision 2 vs Nemotron 3.5 Decision](https://pairvu.com/compare/gemini-decision-2-vs-nemotron-3-5-decision) | 工单路由、票据审核与 Agent 路由选型。比较官方托管、第三方托管和自托管，分别交代成本假设、隐私和误判风险。 |

### 资料边界与来源核对

以下资料于 2026-12-17 逐项核对。上线后，报价、地区、套餐和托管配置按实际复核结果维护。

- [Google 公告](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/)、[模型文档](https://docs.cloud.google.com/gemini/platform/models/gemini/decision)、[AI Studio 定价](https://aistudio.google.com/docs/pricing#gemini-decision-2) 支持 12 月 15 日发布、Preview、输入上限 262,144、单次 1 至 1,000 问、付费标准档每百万输入 token 0.10 美元。生成文本输出价不适用。不得把零生成 token 展示成免费生成能力。
- [NVIDIA 发布说明](https://developer.nvidia.com/blog/nvidia-nemotron-3-5-decision-brings-fast-accurate-decisions-to-ai-agents/)、[BF16](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-BF16)、[NVFP4](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4) 确认 12 月 15 日发布、量化前 8.49B、单次读取上限 131,072、OpenMDW 1.1。约 17 GB 和 7.09 GB 仅为权重。每百万 token 0.042 美元仅适用于 [DeepInfra NVFP4 报价](https://deepinfra.com/nvidia/NVIDIA-Nemotron-3.5-Decision-8B-NVFP4)。本地成本由实际吞吐、GPU 和运维决定。
- [Artificial Analysis Decision Index v2.1](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index) 的 [Gemini 79](https://artificialanalysis.ai/decision-models/gemini-decision-2) 与 [Nemotron 66](https://artificialanalysis.ai/decision-models/nemotron-3-5-decision) 属于同一第三方指标。Nemotron 为 DeepInfra 的 NVFP4 吞吐配置。另一套 Decision Index 0.4.1 的 56.53 单列。保留配置差异，禁止据此计算本站综合分或推算业务准确率。
- [Duet 使用条件](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) 由 Opus 5.5 解释默认模型、账单地区、资格与额度，Fable 5.2 只补切换条件。[Codex 长任务](https://learn.chatgpt.com/docs/long-running-work?surface=app) 由 GPT-6.3 Astra 解释设置和额度消耗，区分 [模型开放范围](https://openai.com/index/introducing-gpt-6-3-astra/) 与实际可见功能。三张档案均保留原 URL、Title、H1 和 canonical。
- 不新增独立基准页、榜单、应用页、推理工具、价格计算器或定时任务。后续依托原 GSC 周报依据查询词与页面追踪，未取得的效果数据不得填零。

### 生产与搜索跟进

- 已完成发布。[生产记录](../operations/evidence/PIVOT-24/release-record.json) 对应提交 `65039706e0b0069d97679be37e0c3521fe00e4ae`，Cloudflare Worker 版本 `4be24a90-6b7d-476a-8184-ed5f97f9279e`。北京时间 2026-12-17 13:49:00–13:49:22 为生产独立复验窗口，非精确流量切换时刻。健康接口双标识一致，本地与生产各 12 项定向 HTTP 检查通过。线上 sitemap 73 个唯一网址，31 张模型档案、30 张对比页。移动端检查采用布局规则审查，未做真机测试。
- 三个新增网址在 `sc-domain:pairvu.com` 各检查一次。请求前均显示“Google 无法识别此网址”，未检测到引荐站点地图和引荐来源网页，无上次抓取时间，双方 canonical 不适用，已收录 0/3。三页分别请求编入索引一次，均收到优先抓取队列成功回执。提交后的抓取和收录尚待确认，未重复提交站点地图。
- 已更新原 `pairvu-gsc` 周报并回读比对，原 17,898 字提示完整保留，新长度 18,816 字。原状态、对话与每周三 10:00 北京时间不变，下一次为 2026-12-23。复查发现、实际抓取日期、收录原因和 canonical。按原周报节奏查看首个覆盖 7、14、28 天的完整窗口，分别检查两个型号、定价与双向对比查询的曝光、点击、CTR、排名和落地页，并观察 Duet、Persistent Mode 的旧档案归属。可用数据取决于 Google 报表和登录会话。

## GSC 周报 · 2026-12-16（本次部分完成）

本次使用既有 `sc-domain:pairvu.com` 浏览器会话，只读网址检查。**DeepSeek 两张新页已从12月15日“Google无法识别网址、无抓取记录、未收录”推进为2/2已识别、有抓取记录、已收录。** 后续观察转为持续收录、抓取变化及真实查询词落地页，不再把它们作为尚未发现批次。当前检查不提供首次发现、首次抓取或首次收录日期。

| 第二阶段重点页 | 12月9日最后抓取原值 | 本次最后抓取原值 | 变化与收录 |
|---|---|---|---|
| `/benchmarks` | 2026-12-05 04:29:49 | 2026-12-11 21:08:44 | 推进；已收录 |
| `/compare/claude-vs-gpt` | 2026-12-04 04:36:14 | 2026-12-04 04:36:14 | 未变；已收录 |
| `/compare/gpt-vs-gemini` | 2026-12-06 10:54:32 | 2026-12-06 10:54:32 | 未变；已收录 |
| `/compare/claude-vs-gemini` | 2026-11-13 21:29:00 | 2026-11-13 21:29:00 | 未变；已收录 |

四页均为 Googlebot 智能手机版抓取成功、允许抓取与索引、用户canonical自指、Google选择所检查网址。时间按GSC界面原样保留，显示时区仍未确认；严格的上线后抓取换算判定维持未核实。未读取已抓取HTML，不声称具体新增文案已经进入索引。

| 本次持续观察页面 | 本次最后抓取原值 | 本次收录 |
|---|---|---|
| `/models/claude-haiku-5-5` | 2026-12-05 07:37:49 | 已收录，与12月9日抓取日期相同 |
| `/compare/claude-haiku-5-5-vs-claude-opus-5-5` | 2026-12-07 18:49:56 | 已收录，与12月9日抓取日期相同 |
| `/models/deepseek-v4-1-flash` | 2026-12-15 13:02:38 | 已收录，较12月15日未知网址基线推进 |
| `/compare/deepseek-v4-1-flash-vs-deepseek-v3-2` | 2026-12-15 13:25:28 | 已收录，较12月15日未知网址基线推进 |

这四页同样抓取成功、允许抓取与索引，双方canonical一致。Haiku引荐来源仍分别为leaderboard、Haiku档案。DeepSeek档案未检测到引荐sitemap或来源；其对比页的sitemap字段显示临时处理错误、来源未检测到。这不等于无法识别网址，也不证明全站sitemap失败。没有重复提交索引或sitemap、点击验证修复或实时测试。

12月12日六页批次本次有成功结果**4/6**，四页均已收录、抓取成功、允许抓取与索引、双方canonical一致：`/compare/gpt-6-3-astra-vs-gpt-6-2-astra`抓取2026-12-12 21:31:03；`/compare/gpt-6-3-astra-vs-gpt-6-2-sol`、`/models/gpt-6-luna`、`/models/gpt-6-1-terra`均为2026-12-12 21:31:02。`/compare/gpt-6-luna-vs-gpt-6-2-sol`本次无返回证据，`/compare/gpt-6-1-terra-vs-gpt-6-2-sol`请求出现GSC“出了点问题，如果此问题仍然存在，请过几个小时再试”，均记本次未核实。12月13日6/6已收录保留为历史，不能当作本次6/6实查。

本次共有**12个唯一网址取得可见成功检查结果，12/12已收录**；不是全站逐页检查，不推算当日全部网址收录率。70个规范网址仅沿用12月15日发布清单，本次未重新读取线上sitemap，不冒充当日实际分母。

**未完成项目为PARTIAL/BLOCKED。** GSC中途报错、持续加载，浏览器恢复连接后，新开效果报表导航也超时。故本次最新完整7天与前7天、28天背景、新六页和DeepSeek两页的曝光/点击/CTR/平均排名、查询词×页面及美国拆分未取得，不填0、不把原标签既有缓存数字当本周数据。Ergo两页、两best、Astra修复页、GPT六页、Neon/Argon四页及其它历史批次、本次sitemap状态/最后读取/发现数、索引排除原因样例和当前清单匹配也未完成；旧记录仍为历史，没有据此宣称故障、恢复、内容刷新或扩页条件通过。

如需在下次周报前补齐，请在GSC恢复后导出：效果的页面、查询及查询×页面明细（最新完整7天与前一等长7天、可得28天，注明实际截止日、网页搜索类型、国家/设备筛选和四项指标）；sitemap状态/最后读取/发现数；排除原因URL明细；未完成重点页的网址检查记录（最后抓取原值及其时区、索引原因、抓取及索引许可和双方canonical）。本次没有得到新的效果截止日或数值基线，不预设具体窗口、不请求重复提交。

原 `pairvu-gsc` 已通过 automation_update 追加本次已收录基线及未完成项，并回读确认；原16357字提示词完整保留为新提示词后缀，新提示词17898字，摘要 `c914991691be455b28b714f1d0ddf42c3bd1048d89db6f72d3dfd87810184379`。任务ID、名称、ACTIVE、heartbeat、创建时间、目标对话及每周三10:00 Asia/Shanghai均不变；下一次按原周期为**2026-12-23 10:00**。全部历史检查项保留，没有新增任务或改变频率。

下一步由原任务自动补查缺项并持续观察已收录页面，依赖Google报表恢复和有效会话；需要补齐本次报告时可提供上述人工导出。运行仅观察、报告、原任务基线与现有文档记录，没有开发、测试、构建、提交推送或生产发布；原用户浏览器标签保留，临时新开导航失败后清点未发现遗留临时标签。

## DeepSeek 两页 GSC 主动提交及原复查任务更新 · 2026-12-15

本次为发布完成后另行授权的 GSC 随访，覆盖下列两页。在 `sc-domain:pairvu.com` 逐页检查并各请求编入索引一次，两个成功弹窗均显示“已请求编入索引”“已将网址添加到优先抓取队列中”。**提交成功 2/2，当前实查收录 0/2；加入队列不等于已抓取或已收录。**

| 页面 | 本次网址检查基线 | 请求结果及成功确认后的记录时间（北京时间） |
|---|---|---|
| `/models/deepseek-v4-1-flash` | Google 无法识别此网址；尚未收录 | 已加入优先抓取队列；2026-12-15 11:50:08 |
| `/compare/deepseek-v4-1-flash-vs-deepseek-v3-2` | Google 无法识别此网址；尚未收录 | 已加入优先抓取队列；2026-12-15 11:52:02 |

两页均未检测到引荐站点地图或引荐来源网页，最后抓取、用户代理、抓取允许、抓取结果、索引允许、用户声明及 Google 选择的 canonical 均显示不适用。这是 GSC 当前记录，不能据此认定线上 sitemap 缺少两页。未取得首次发现、首次抓取或首次收录时间，也未读取本批效果数据。记录时刻不是精确点击、Google 抓取或收录时间。没有重复提交 sitemap，没有另行点击实际网址测试；索引请求自动进行的可索引验证已完成。

原 **Pairvu GSC 分批收录周报**（`pairvu-gsc`）已通过 automation_update 更新并回读确认：保持 ACTIVE、heartbeat、原名称、目标对话和每周三10:00 Asia/Shanghai；下一次仍为 **2026-12-16 10:00**。原提示词14372字完整保留为新提示词原样后缀，新提示词16357字，保存摘要 `5c284e95e1f97af2b173250a4863e614c0e8bfb00b85dfe1b5fbd08ebf93ce06`。未新增任务或改变频率。

后续逐页观察发现来源、最后抓取原值与时区、抓取结果、索引状态/原因及双方 canonical。本站首发12月15日，生产独立确认窗口11:37:00.767–11:37:04.821（北京时间）；只在确认 GSC 时区后与窗口结束比较上线后抓取，窗口内则结论不确定。型号首发9月10日、1214更新12月14日及资料核对日期不得充当本站首发或 Google 日期。

效果观察区分型号/API/价格词进入新档案、V4.1 Flash vs V3.2词进入新对比页，并只读检查是否分散到既有 DeepSeek 页面。固定数据截止、搜索类型和筛选口径，提供可得完整7天对照与28天背景；首发不足窗口按实际可用天数，截止早于首发标“上线后数据尚不可得”，不填假零、不用上线前空白算下滑。六页已收录批次的效果观察、Haiku、第二阶段四页抓取日期、Ergo及所有历史检查项完整保留。不自动重提索引或 sitemap，不自动更改TDK、URL或canonical。

本次仅两次主动索引请求、原任务和现有文档更新及提交推送；没有开发、应用测试、构建或生产发布。当前库存70个规范网址不代表70页已逐页收录核实。剩余依赖 Google 更新及有效 GSC 会话，由原任务自动复查；无须用户再授权或新增任务。[本次记录](../operations/evidence/PIVOT-23/release-record.json) · [完成记录](../operations/evidence/PIVOT-23/completion.md)。下方发布时的 GSC 排除为历史阶段边界，本次授权单独记录，不改写原始发布与验收证据。

## DeepSeek V4.1 Flash-1214 · 2026-12-15 authorized scope

**Published and independently verified.** Release `78a3cdd2df52de2bf0112d782d5cc6a4c4619ce9`, Cloudflare `788efdb6-45e4-41fa-af14-59cddd9f82ac`.12/12targetproductionGET200, exacthealthSHA/version,70canonicalURLs/29profiles/29comparisons, dates/source/tariffs/oldidentitiesandlinkspassed. Publicconfirmation2026-12-15 11:37:00–11:37:04 Asia/Shanghai (observation, notexacttrafficswitch). [Productionrecord](../operations/evidence/PIVOT-23/release-record.json) · [completion](../operations/evidence/PIVOT-23/completion.md). Bothnewroutes arepublic. NoGSC/taskchange/Argonrepair; index/query-pageperformance observationsremainfollow-up, notassumedindexed. Evidence-onlydocumentationpushendsunitwithoutseconddeploy. Earlierlocal-only/releasereadyparagraphsarehistorical.

Localimplementation andindependentacceptance PASS exact`f1b58a3712d3eb977eeee8e8168244a93dd84cc6`. Originalsource-fidelityFAIL preserved; files-through-existing-APIs, unverifiedarchitectureparameters andold-page directprofilelinks corrected byoriginaldeveloper, fouraffectedroutesrechecked, unchangedproof reused. Useralreadyauthorizedpublication; GitHub-first release followsownedservercleanup andfullcleantree. No additionalfeature/GSC/taskactions.

UserauthorizesexactlyoneV4.1Flashprofile andoneV3.2versioncomparison plusnecessaryoldDeepSeekversionlinks/sharedcatalogrows. Actualbaseline68/28/28; intended70URLs/29modelprofiles/29comparisonpages,excludingindexes. PreserveSept10firstrelease,Dec14checkpointandDec15checkeddate; conditionalUSDpeak/offpeak/cacheandUTC/holidayrules,unknownV3.2currentquotesandmaximuminput;nativeComputerUsepositioningisvendorreport. ExistingthreeDeepSeekTDKandpairidentitiesstay. Nonew1214aliaspage/genericcomparison/guide/benchmark/functionality,Argonrepair,GSCortaskwrites. [Frozencontract](../operations/contracts/PIVOT-23.md) · [verifiedfacts](../operations/evidence/PIVOT-23/source-decisions.json). IndependentacceptanceandGitHub-firstsamecommitdeploymentrequired; no broadtests or extra build.

## GSC 逐页结果与原任务更新 · 2026-12-13

本轮6张新增页面已在 `sc-domain:pairvu.com` 逐一进行网址检查，均显示“网址已收录到 Google／网页已编入索引”：**实查6/6，已收录6/6**。已收录页面未重复请求编入索引。本条记录来自刚完成的浏览器检查；文档与任务更新不再次运行 GSC。本站首发仍为2026-12-12，检查日期不代表首次发现、抓取或收录日期，也不代表全站68个网址已逐页检查或全部收录。本轮没有读取各页最后抓取/canonical详情或效果数据，不补造这些字段。

| 新页面 | 本次网址检查结果 |
|---|---|
| `/compare/gpt-6-3-astra-vs-gpt-6-2-astra` | 已收录 |
| `/compare/gpt-6-3-astra-vs-gpt-6-2-sol` | 已收录 |
| `/models/gpt-6-luna` | 已收录 |
| `/compare/gpt-6-luna-vs-gpt-6-2-sol` | 已收录 |
| `/models/gpt-6-1-terra` | 已收录 |
| `/compare/gpt-6-1-terra-vs-gpt-6-2-sol` | 已收录 |

原任务 **Pairvu GSC 分批收录周报**（`pairvu-gsc`）已通过 automation_update 更新并回读确认。保持 ACTIVE、heartbeat、原目标对话和每周三10:00 Asia/Shanghai；下一次按原计划为 **2026-12-16 10:00**。旧提示词12785字完整保留为新提示词的原样后缀，新提示词14372字；保存摘要 `077ff73ae75a33073ec0dd1053d79b6f7c095a77d6d62b37b27f61ea59290049`。没有创建新任务、变更时间或删除历史检查。

后续重点为上述6页的逐页曝光、点击、CTR、平均排名，以及真实“查询词×落地页”对应关系：型号词是否进入档案、vs词是否进入对应对比页，是否出现同词分散到其他既有页面。固定GSC日期截止、搜索类型及筛选口径；使用最新完整7天与前一等长7天对照，并给可得28天背景。上线不足完整窗口时按12-12起实际可用天数报告；首发后的效果数据尚不可得时标无数据/未知，不拿上线前空白算下滑。美国数据如可得则单列，查询匿名/明细合计与页面总数的差异明确说明。当前尚无本批实际曝光、点击或查询词数值基线，第一次真正取得效果数据时才建立。

原第二阶段四页抓取对照、Haiku持续收录、Ergo及全部历史批次、sitemap与异常复查保留；已经收录的本批页面持续留意退回，但不再作为尚未发现的初始批次。短期无曝光或词页分散只报告，不自动改标题、URL、canonical或扩页。后续只读给报告，缺会话交用户登录或请求同窗口/筛选口径的页面、查询及查询×页面导出；不重复提交sitemap/索引、不点验证修复、不做实时测试、开发、测试或发布。

[本次观察及任务保存核对记录](../operations/evidence/PIVOT-22/release/release-record.json) · [本轮完成清单](../operations/evidence/PIVOT-22/completion.md)。本次授权仅文档与原任务更新、提交推送；历史发布和原独立验收证据不改写。

## Authorized deduplicated content implementation · PIVOT-22

**Production published and independently verified (2026-12-12).** Release `b89a8829ab83b8621e2d779db312c3d2f715ae91`, Cloudflare version `aa6f8dfd-d6a7-4fb7-8399-c09a0bdf101e`. Fresh remote checks and single release build/deploy completed; no migrations required. Six new routes and embedded calculator publicly enabled.15 target HTTP200,68 canonical URLs/28profiles/28comparisons; calculator normal and272K boundary hydration independently accepted. HTTP confirmation21:18:53–21:19:18 Asia/Shanghai; browser acceptance completed21:20:56. Times are observations, not exact traffic switch or Google dates. [Production release record](../operations/evidence/PIVOT-22/release/release-record.json). Only evidence/documentation archival follows; no additional deployment, development, tests, GSC or task changes. Earlier authorization/local-only paragraphs below are historical.

**Production release authorized (2026-12-12).** User explicitly authorizes push/deploy and targeted verification of this unit. Accepted runtime remains `4ff507b`; release adds authorization/docs only. Follow existing GitHub-first gate; one required release build,15 read-only production GETs and one two-case calculator hydration check. No extra development, broad tests, GSC or automation changes. Prior local-only status below is historical, not a current authorization blocker.

**Local implementation and independent acceptance complete (2026-12-12).** Final runtime candidate `4ff507b5f559beb04a1b215eb44f477860a89c82`:68 canonical URLs,28 model profiles and28 comparisons. Six new routes; no independent tool/benchmark/guide page. Final C acceptance also repairs the inherited false benchmark-coverage message in both new upgrade comparisons; original B review and subsequent finding are retained. All owned services/browser overrides cleaned up. This unit is committed locally only: no push, production release, production enablement, GSC or automation change. [Completion, exact routes and remaining release gate](../operations/evidence/PIVOT-22/completion.md). Earlier stage entries below are historical handoffs, not current blockers.

Stage B independently accepted at `cc85a4f006b41496dfe6e9c05092f0efcfc17da1`: original AA evidence kept separate from vendor reports, embedded five-category text-token calculator with explicit billing conditions. Formula and five-route SSR PASS; real browser normal/boundary/error and390px containment PASS (controller operated, original reviewer independently assessed originals). Inventory remains64; no tool/benchmark route. Stage C now authorized to proceed after owner cleanup.

Stage A independently accepted at `fc8787df2c8885215499498f002f6527ad695608`: two distinct upgrade comparisons, verified API release and migration facts, homepage per-source dates; seven scoped routes and64-URL inventory PASS. Stage B begins only after this acceptance. Production remains unchanged.

Current baseline62URLs/26models/24comparisons. Execute sequential independently accepted stages: A two exact Astra6.3 upgradecomparisons and existing release/migration/date facts →64/26/26; B originalAA Max/indexv5.0.2 evidence and native text-token cost calculator embeddedin existingpricingpage →sameinventory; C Luna andTerra profiles pairedwith existingSol6.2 in two source-backed comparisons →68/28/28. Terra/Sol is chosen from verified visual/tool/cost differences; no unsupported qualitywinner. No separatetools/model-namedbenchmark/guide route, no recreatedAstra/Fable pages, no liveAPI/modelusage, payment/auth/database, composite ownscore, newtelemetry, GSC/taskwrites or bulk expansion. The textcalculator excludes audio/image/tool/regional/background/retrycharges and compares identical billedusage only. StandaloneCodex/Persistentguides remain deferred evaluation; sourcebeta/migrationinformation fits the existingmodelpage. [Frozenstagesandboundedacceptance](../operations/contracts/PIVOT-22.md) · [verifiedfacts](../operations/evidence/PIVOT-22/source-decisions.json). Implementationauthorized; release requires explicitcurrent-unit authorization and GitHub-firstgates. Preserve historical inventories, originalFAIL/PARTIAL evidence and unaffectedPASS reuse; no broad retesting.

## Authorized Fable expansion and Astra version follow-up

**Production publication complete.** Contentrelease `2ad547b` / Cloudflare `584da211-9ef1-4945-9f5c-ecff887a79b1` first confirmed the new model200. The subsequent independently accepted one-flagrelease `ed5ca42` / `8f00174b-c920-4f71-84a2-53ebf5a6e705` enabled prepared old-page versioninbounds. Both stages passed9independent productionGETs; final inventory62URLs/26models/24comparisons. ThreeAstra profiles each have two siblinglinks/no selflink, four oldpairnotices retain comparisonidentities, Fablefullprofile and directory are public. [Actual release evidence](../operations/evidence/PIVOT-21-release/release-record.json). Originalfailures and the firstCLIpartial-trigger warning are retained; finalCLIpublication succeeded. No migration/GSC/task/queuebusinessflow tests were added. Localresourcescleaned; archive/pushdocs only, no thirddeployment. Existingreadonlyobservations continue unchanged and dependonGoogle/session; newlypublished does not mean indexed. Earlier not-published/gateOFF statements below are historical.

The user has now explicitly authorized pushing and publishing both proposed release steps. First publish the accepted content and verify the GPT-6.3 Astra production URL200; only then commit/push/enable the prepared old-page inbounds. Preserve all prior independent acceptance and originalfailures. Scope stays62URLs and static content, with no GSC/task writes or broadtests. The following earlier not-published status is historical until release evidence is recorded.

Completed locally in candidate `8b23ddf`; [content review](../operations/evidence/PIVOT-21-B/review-content-rework.json) and [mobile/UI review](../operations/evidence/PIVOT-21-B/review-mobile-final.json) both PASS. The complete Fable profile has its own intent, exact requestedTDK, per-row officialsources, platformIDs, caching/defaultcontext/media-limit facts, generationprices and fiveFAQs. Sources correct GoogleCloud6.2ID and PDF-pageunits. Astra version table/relativelabels and directory26→24→26 control are implemented; the toggle groups Astra explicitly and retains other records. The working controller Browser session supplied real390px originals to independentQA; missingmobile acceptance is now complete, while all originalfailures remain preserved. Temporaryserver/tab/viewport are cleaned. **Not pushed or published**; old-page6.3inboundgate remainsOFF pending realproduction200 and releaseauthorization. [Completion](../operations/evidence/PIVOT-21-B/completion.json).

The latest attachment is now authorized for implementation before any further browser recovery. Preserve62 canonical URLs,26profiles and24comparisons: no additional route. Expand the existing Fable profile with individual source/date links, platform IDs, default1M/no long-contextpremium, 600images-or-PDF-pages units, generationpricing and five model-specificFAQs. Keep model intent separate from the comparison page. Add only explicit Astra version metadata/history and the requested directory Latestversiononly checkbox; Previous is not Retired. New source evidence corrects the attachment: current GPT-6.2 Astra docs also list its Google CloudID. No guessed maximuminput or qualitywinner. Unknown claims are bounded to checkedofficialsources. Prepare old-page6.3inbounds behind an OFF publicationgate until its production route200 is actually confirmed. [Frozen appendix](../operations/contracts/PIVOT-21.md) and [source addendum](../operations/evidence/PIVOT-21-B/source-addendum.json). Revalidate only this delta, retain unaffected prior passes and original failures, then attempt the single missing mobile check last. No GSC/task actions or release authorization are added.

# GPT-6.3 Astra and Fable 5.2 · December 12, 2026

Implement exactly two new routes: `/models/gpt-6-3-astra` and `/compare/fable-5-2-vs-gpt-6-3-astra`. Expand the existing Fable profile, retain its URL and all historical Astra pages, and reuse the catalog/directory/price consumers. Target inventory62 canonical URLs /26 profiles /24 comparisons. [Bounded contract](../operations/contracts/PIVOT-21.md) and [official source decisions](../operations/evidence/PIVOT-21/source-decisions.json) freeze the scope. Base USD8/40 does not apply above272K Astra input: show USD16/60 for the entire long-context request and the verified cache conditions. OpenAI-published common benchmark rows retain publisher/configuration limits and separate units; they are not Pairvu independent tests or a composite ranking. Verified December12 facts replace old unknowns; unverified release/input limits remain explicit. No bulk expansion, new benchmark/product pages, GSC writes, automation changes or live inference. Implementation and independent acceptance precede a separately authorized GitHub-first production release. The prior 60-page GSC history remains historical; do not relabel new pages as indexed.

Implementation is complete in runtime candidate `4c08c06902908717bd3d4a5fa065505db85d9cef`. [Independent acceptance](../operations/evidence/PIVOT-21/review-original.json) passed seven of eight frozen groups; only the required mobile browser check remains **PARTIAL/BLOCKED**. [The update-era supplement](../operations/evidence/PIVOT-21/review-supplement-mobile.json) records the missing bundled browser-service module. This is not a content failure or an acceptance PASS. Typecheck and scoped source/SSR/metadata/link/sitemap checks passed; no further product changes are authorized by the tool failure. Local server3031 is stopped. No push, production publication, GSC operation or task update occurred. Next step requires the Browser runtime to be restored, then only the missing group is checked; explicit release authorization follows full acceptance.

## Browser-only follow-up: attachment deferred

The user requested keeping the attached Fable expansion/version-history/latest-only-filter proposal out of implementation and publication for this round. No runtime change was made. Only the missing mobile acceptance group was resumed by the original independent reviewer; the seven passing groups were not rerun. Loading the current Browser client and one documented kernel reset still hit the missing older service component; one existing native Chrome first-state request also returned no UI. [Follow-up evidence](../operations/evidence/PIVOT-21/review-mobile-native-attempt.json) preserves the failures alongside the original reviews. Acceptance remains PARTIAL/BLOCKED, with no mobile screenshot or overflow measurement. The temporary server is stopped and generated references restored. Next action requires application-side Browser/desktop-control recovery, then only group7 is completed. No automatic retries, content additions, push, production release, GSC request or automation update.

# Pairvu model-content roadmap and evidence rules

This is the single current route into Pairvu model-content planning. Work advances one independently accepted and production-verified stage at a time; completing code for a later stage early is not allowed.

## Comparison and directory controls · December 4, 2026

The published product step covers the existing /compare selector and /models client filters, sorting and lifecycle column. [The implementation contract](../operations/contracts/PIVOT-20.md) fixes the scope and acceptance. Parameter views use /compare?a=…&b=… with server-produced noindex, retaining the canonical comparison index. Human-researched comparisons remain the indexed editorial pages. The public canonical inventory stays 60 URLs and 25 model records. Query combinations are excluded from sitemap and generated index lists. Google may crawl these URLs to read noindex. [Google indexing guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing) supports the distinction between indexing control and crawling. Directory filtering stays in browser memory and retains the current URL. Price bands and sorting use listed input USD per million under the recorded billing conditions, with unknown quotes separate. Lifecycle labels preserve cited channel limits and an Unverified fallback.

Candidate `f02ceb4` passed [eight independent local acceptance groups](../operations/evidence/PIVOT-20/review-original.json). Actual browser flows verified native A/B submission and reversed order, noindex/canonical behavior, Google filtering to four models, zero-result recovery, reset, four numeric orderings, lifecycle labels and unchanged directory URL. Five original query HTTP responses contain noindex; plain /compare and an editorial comparison remain indexable. Final typecheck passed. The local browser tab and server have been cleaned up. The user authorized publication and release `0f2bafc` passed [independent production acceptance](../operations/evidence/PIVOT-20/production-review.json) on December 4. HTTP confirmation ran from 00:08:36.924 to 00:08:41.100 Asia/Shanghai, and actual browser checks completed at 00:12:57.348. Both controls are public, the canonical inventory remains 60, and query variants are noindex. The conservative complete-confirmation threshold for later crawl review is `2026-12-03T16:12:57.348116+00:00`, rather than a claimed exact routing switch. Original measurement windows and the collection schema remain intact. Those windows span this release, so aggregate changes alone cannot establish feature impact. Existing observation tasks continue on their original schedules.

The December 1 total of 73 excluded URLs was an all-known-site report including historical URLs. The December 2 sitemap inspection matched its then-current 58 URLs to indexed examples. The two Ergo pages subsequently increased inventory to 60; their GSC discovery/crawling/indexing is still uninspected and belongs to the existing follow-up. Neither historical aggregate establishes a current exclusion count for the 60 pages. No growth or ranking guarantee follows from these controls.

Search with a static index, a recent-change feed, consolidated missing-evidence presentation, an aligned-score scatterplot and machine-readable exports remain future candidates. A checked date records a verification, while an update feed requires an explicit documented change event. Historical CursorBench 4.0 records and current 4.1 methodology need separate labels in any search result or chart. An evidence overview would add an indexed route and needs separate scope approval. Reuse the existing observation tasks before choosing the next product feature. Live multi-model inference, mass indexed pair generation and a composite quality score remain outside the product boundary.

## Ergo comparison · December 3, 2026

The user requested the rising query ergo vs opus. Limit this addition to [/compare/ergo-vs-opus](https://pairvu.com/compare/ergo-vs-opus) and its necessary [/models/amazon-ergo](https://pairvu.com/models/amazon-ergo) profile. Reuse the current catalogue and directories. The intended inventory becomes 60 canonical URLs, 25 model profiles and 23 comparisons including the existing fixed three-way page. This is one sourced editorial addition. Broader comparison expansion remains subject to the existing observation and quality gates.

[Verified source decisions](../operations/evidence/PIVOT-19/source-decisions.json) distinguish Amazon Ergo-1.0, released December 1, from Claude Opus 5.5. Prices are tied to the exact API channel and service tier. Amazon's launch table provides owner-reported exact-model scores. Its full matched agent/harness revisions and reasoning budgets were not established from the checked sources, so the comparison presents the figures with their provenance and limits. It does not derive a composite quality score or a controlled speed winner. Equal-token cost calculations state their assumptions. Open weights and the custom license terms are described separately from hosted API costs.

[The bounded implementation contract](../operations/contracts/PIVOT-19.md) freezes the source, render, linking, sitemap and calculation checks. Runtime candidate `330bd4d` passed [eight independent local checks](../operations/evidence/PIVOT-19/review-original.json), including the two ordinary route renders, exact source provenance, calculations and inventory. The user authorized publication and release `2891067` passed [independent production verification](../operations/evidence/PIVOT-19/production-review.json) on December 3 at 10:15 Asia/Shanghai. Both routes are publicly available, with 60 sitemap URLs, 25 profiles and 23 comparisons. The conservative production confirmation threshold for future crawl review is `2026-12-03T02:15:39.985Z`. First discovery, crawling and indexing of these two new URLs have not been inspected. The existing `pairvu-gsc` prompt was updated through Automations and read back ACTIVE on December 3. Its Wednesday 10:00 Asia/Shanghai schedule, identity, name, thread and all prior checks are preserved. The next regular run is December 9 at 10:00. It now explicitly reviews this first-publication batch of two URLs for Google discovery, sitemap/referring pages, last crawl and timezone, index status/reason, fetch and indexing permissions, and both canonicals. Compare crawl times against the conservative production-confirmation threshold above after confirming the GSC timezone. Retain the four Stage B pages and Haiku priorities. Current inventory is 60 URLs; December 2's 58-indexed result remains a historical baseline. The follow-up changed the existing task and documentation only. [Saved follow-up record](../operations/evidence/PIVOT-19/release.json)

## December 1 review and price correction

The December 1 production read found the November introductory quote still leading the shared Argon and Carbon tables. The [Gemini Developer API Standard price sheet](https://aistudio.google.com/docs/pricing) lists USD 4 input, 20 output including thinking and 0.20 implicit cached input per million tokens from December 1 for each model. Through November 30 the rates were 2, 10 and 0.10. Google gives dates without a boundary timezone. The [price correction](../operations/contracts/PIVOT-18.md) applies these terms to the existing records. Candidate `a85c060` passed [independent local acceptance](../operations/evidence/PIVOT-18/review-original.md) for ten affected routes. Release `30f4c16` passed independent production verification on December 2 at 10:32 Asia/Shanghai. Both models showed the December Standard rate first on the home page, model directory, pricing page and leaderboard. [Production evidence](../operations/evidence/PIVOT-18/production-review.json)

Keep the observed 58 URLs. The November 2–29 GSC report showed 668 impressions and 5 clicks; the first-party report returned zero finalized summaries from its November 27 activation through December 1 at 19:28 Asia/Shanghai. These windows cannot establish a click-delivery failure. The December 2 read-only GSC review matched all 58 current URLs to the indexed list for this sitemap. Google last read it successfully on December 1. All 21 priority URLs inspected individually were indexed with matching canonicals. The crawl records for the Chinese models shortlist and Claude vs Gemini still predate their November edits. The weekly reviews on December 14 and 28 own the decision pilot's complete observation windows. Kimi K2 retains its published planned year-end retirement status.

## Decision support work · current as of November 27, 2026

The [58 canonical URLs](../operations/evidence/PIVOT-17/inventory.md) cover 24 model profiles, 22 comparisons and 12 other pages. The Qwen preview is an archive. Keep Carbon’s historical CursorBench 4.0 evidence and current 4.1 results distinct. Older dated entries below describe their original releases.

Pairvu maintains English research for readers choosing an exact model for a task. Each material number, state or recommendation identifies its model ID or version, API or consumer channel, source and date. Specify context and output limits separately. For prices, include currency, region, billing mode, unit, cached/uncached assumptions and effective dates. Distinguish official non-disclosure, pending verification, conflicting sources, history and inapplicable fields. Display factual effective dates separately from editorial edits and source access dates. For quality comparisons require the same benchmark version, split, scoring, harness, tool access and comparable reasoning budgets. Explain the observed trade-off if results support one; otherwise explain the missing comparison condition.

| Stage | Deliverable and acceptance |
|---|---|
| 1 · Baseline and stewardship | Current sitemap inventory with intent, first publication and dated inspections. Existing observation owners and due dates below. |
| 2 · Editorial pilot | Three existing comparisons and four linked profiles in the [unit contract](../operations/contracts/PIVOT-17.md). For each decision show the exact candidates, workload, decisive constraint, limitations and dated source. Recalculate example bills under explicit assumptions. |
| 3 · Navigation and observation | After pilot acceptance and production verification, add three groups of three candidates within /compare for coding, long context and low-cost batch. Verify actual batch availability, price conditions and completion windows. Record directory-to-profile visits, comparisons opened, task candidate clicks and official source clicks by purpose. Before enabling, verify the production sink, privacy notice, minimization and report access. |
| 4 · Product review | From actual measurement enablement, check at 14 and 28 days. Count eligible visits and observed actions with their denominators. Source clicks indicate further research. Use optional direct feedback to learn whether readers actually chose a model. Expand existing profiles in groups of 3–5 according to observed gaps. |

Stage 2 passed independent local acceptance on candidate `8594d19`. The [original review](../operations/evidence/PIVOT-17/review-original.md) covers the seven pilot routes and a historical comparison control. The seven pilot pages were published from `0e2ec71` and independently observed on November 26 at 22:18:05–22:18:14 Asia/Shanghai (Cloudflare `43169b70-4bf3-4ba3-b48e-ffaa8b74c3e1`). The [production review](../operations/evidence/PIVOT-17/production-artifact-correction.json) confirms the pilot content and inventory.

**Observation owners (Asia/Shanghai).** Content weekly on Nov 30 at 09:30 prechecks Argon and Carbon. The existing monthly review on Dec 1 at 10:30 checks actual effective Google Developer API Standard input, output and implicit-cache prices and the production display. Latest published evidence was checked Nov 24. Introductory USD/M 2/10/0.10 and announced 4/20/0.20 need dated confirmation at transition; Google’s timezone is unspecified. Use the [owner price sheet](https://aistudio.google.com/docs/pricing); flag ambiguity for the next check. Weekly content review prioritizes expired terms and those due within seven days.

GSC weekly on Dec 2 at 10:00 matches each batch against the current sitemap, preserves the Haiku and post-edit crawl checks, and records inspected, indexed and unknown counts. The full November 16 inspection found 43/45 indexed; November 18 confirmed both Haiku pages and November 25 checked four core URLs. Fresh coverage of all 58 is pending. Report impressions, clicks and query/landing-page totals separately from first-party navigation signals. Report weekly source problems, overdue checks, material changes and the smallest next action. Keep expansion conditional on stable batch index coverage, evidence quality and observed demand.

The [stage 3 production record](../operations/evidence/PIVOT-17/stage3-release.json) confirms release `85fa2e8` and the public task entry, privacy controls and first-party collector. Use **2026-11-27T13:17:32.804Z** as the verified start for reports. The first 14-day window ends 2026-12-11 21:17:32 Asia/Shanghai; the first 28-day window ends 2026-12-25 21:17:32. The existing Monday content reviews on December 14 and 28 at 09:30 report these completed windows. Use fixed half-open bounds for each milestone. Earlier weekly runs can report available interim counts.

**Decision reporting.** The existing weekly content and monthly product reviews should use the [first-party aggregate query](../scripts/sql/decision-engagement.sql) against the production D1 binding. Use UTC bounds no earlier than enablement, record the observation window, and report raw counts when traffic is small. Use finalized /models views as the denominator for directory-to-profile clicks and finalized /compare views for task group clicks. Read comparison page views alongside clicks on official sources by purpose. One view with several clicks in a category contributes once to that category. Pages closed before the summary arrives may be missed. Report selection as unknown unless the reader provides feedback. Stage 3 passed [independent local acceptance](../operations/evidence/PIVOT-17/stage3-review-original.md) on candidate `177d413`. The Nov 26 production schema lookup and aggregate query succeeded. The pre-activation query returned zero groups and wrote zero rows. With Wrangler --command, pass the SQL starting at WITH (omit leading comment lines).

## Product boundary

Pairvu is a single-language English evidence-linked model comparison publication. It is not an API aggregator, paywall, model tool, CMS, crawler, live-FX service, arbitrary N-model comparator, or universal scoring system. Every material fact identifies the exact model version, owner source, access date, region, currency, and billing mode when relevant.

No published price means unknown, not free. Open weights do not imply a common open-source license. A direct quality score appears only when one source, one benchmark version, and one harness cover both exact versions. Display names may use natural search language, but each page has one canonical URL and no reverse duplicate.

## Qwen retired-preview historical record — PIVOT-16 (2026-11-26)

Released after explicituserauthorization on pushed `f8964221aad1e0405f1f585a70956472e83fbf71`, Cloudflare `543415bd-e6b8-42fb-882e-378905947b9f`. Originalindependentreviewer rebindPASS: docs/evidence-only descendant of acceptedfcb6a4d, runtime/config/dependencies identical, originalsixgroups/fivepageSSR reused without rerender. Single guardedproductionbuild/TypeScriptPASS, fresh exactremote/clean-tree/artifactgatesPASS. Independentproduction18assertionsPASS after artifact-only homecanonicalprobe correction, exactly9websiteGETall200; actualSHA/version, sevencompletebodies/metadata,58URL/date sitemap and retired/history/homefilter/archivebadgebehavior verified. Confirmed online **November26,2026 17:30:09.717–17:30:12.599 Asia/Shanghai** (`09:30:09.717Z–09:30:12.599Z`), not exacttraffic-switchtime. Finalpreupload09:27:28.624Z. [Completion](../operations/evidence/PIVOT-16/completion.md), [finalproduction evidence](../operations/evidence/PIVOT-16/production-artifact-correction.json), [original report](../operations/evidence/PIVOT-16/qa-production-original.json).

OriginalproductionFAIL was solely expectedrootcanonical trailing slash vs actualhttps://pairvu.com; actualmatches sameSHAcompiledindex.html. Artifact-only correction preservedoriginalFAIL, no runtimechange/extraHTTP/SSR. Copypublicenabled, no migration/flag/newdevelopment/modelAPI/GSC/taskaction. Ownerroutingandbilling remains vendorpolicy, no independentendpointtest. Existingtwoautomationhashes unchanged, retiredone-time taskstillabsent, not recreated. Historical local-only statements below describe previousstage, superseded by actualdelivery. Finalarchive docs-onlypush, no secondbuild/deploy; noautomaticadditionalwork, existingread-onlyobservation depends on session/export/source. Historicalcontrolstate/lockunchanged, registry evidenceindexonly.

Release continuation: user now explicitly authorized production. Runtime remains acceptedfcb6a4d; originalreviewer independently rebinds exactdocs-only release descendant without rerender. Then GitHub-first freshremote/cleanSHA, singleguardedbuild/deploy and maximum9targetwebsiteGET acceptance. Models/leaderboard use sameSHAcompiledHTML, not extraSSR. No newdevelopment, modelAPI/GSC/tasks. Earlier local-only statements are historical and superseded for authorization; actualdeployment evidence follows afterrealverification.

Execute only [PIVOT-16](../operations/contracts/PIVOT-16.md). Owner now explicitly confirms previewretired, legacyIDroutesformalQwen4Max atstandardrate andpreviewdiscountended. This supersedes PIVOT15's then-current onlyelapsed-period/unknownpolicy state, but is not a Pairvuendpointtest and not an APIshutdownclaim. Updateexistingprofile/comparison Retired preview metadata/copy, historicalTokenPlanquote vs currentrouting/billing distinction and currentpolicysourceaccessNovember26. Preserve historicalpreviewnumbers/source dates, URLs/selfcanonicals/bidirectionallinks and58/24/22inventory; don't substituteformalmodel's specifications/prices. Homepageexcludesonlythisretiredpreview; shareddirectory/pricing/leaderboardrowretainedwitharchivebadge. No newmodelpage, lifecycleengine/schema/dependency,4.1scores,GSC/tasks/APItest/DBwork.

Sixfrozenchecks, one5pageSSRperrole plusstructuralchecks, no broadtest/crawl/server/build. Currentauthorizationisimplementationonly; localfixedcandidate/independentacceptance then stoprelease-ready, no push/deploy withoutseparateexplicitapproval. Historicalstate/lock/evidencepreserved. Theone-time retirementtaskwascompleted/deleted bypreviousreadonlycheck, do not recreate; existingGSCtaskunchanged.

Implemented locally on `fcb6a4dda6389d6159dad4ce62de73ae683b6bb7`. Developer and independentreviewer each sixgroupsPASS in one5pageSSR, no failures/retries. Two existing Qwen pages explicitlyretiredpreview with ownerlegacyIDrerouting/standardbilling/no olddiscount; historicalquote/specs/date retained and currentpolicysourceNov26 separate. Home excludesonlypreview, directory/pricing/leaderboard row retainedwitharchivebadge and compareindex labels historicalcomparison. 58URLs/24profiles/22comparisonpages and selfcanonicals/links preserved; otherrecords/prices/benchmarks/Argon unchanged. Eightallowlistedruntimefiles, no newpage/engine/dependency. [Original independentreport](../operations/evidence/PIVOT-16/qa-original.json), [completion](../operations/evidence/PIVOT-16/completion.md); raw `/tmp/pivot16-dev`, `/tmp/pivot16-qa`.

Implementation and localindependentacceptance only: no push/build/typecheck/server/deploy/API/GSC/taskactions, no productionenablement. Ownerconfirmation comes from controllerwebretrieval, no rawfile/hash or independently testedrouting claim. Localdocs/evidencearchive separatecommit, then stoprelease-ready evidence; historicalcontrolstate/lock unchanged. Nextaction requires explicituserauthorization forpush/production and actualreleaseacceptance, not automatic. Deletedone-timeretirementtask not recreated, existingGSCtask unchanged.

## Qwen preview schedule correction — PIVOT-15 (2026-11-25)

Release completed after explicit userauthorization. Pushed/deployed `bd8fdaf3ffdfba8add2941978b3008467ce06418`, Cloudflare `55d94e70-7715-461e-8a15-82ba7d89d585`. Originalreviewer exactSHArebindPASS: onlydocs/evidence changed since acceptedb0d94ad, no runtime/config/dependency changes, previousfourpageSSR reused without rerender. Single guardedbuild/TypeScriptPASS, fresh exactremote/clean-tree/artifact gatesPASS. Independentproduction14assertionsPASS, exactly7websiteGETall200; actualhealthSHA/version, fivecompletepagebodies/metadata and58URL/date sitemap verified. Confirmed online **November25,2026 11:13:02.079–11:13:05.246 Asia/Shanghai** (`03:13:02.079Z–03:13:05.246Z`), not exacttraffic-switchtime; finalpreupload02:58:59.923Z. [Completion/evidence](../operations/evidence/PIVOT-15/completion.md) and [production original](../operations/evidence/PIVOT-15/qa-production-original.json).

Publiccopyenabled, no migration/flag. Officialperiodended10:00UTC+8, actualmodelAPIavailabilitystillunverified; websiteGETsuccess does not verify modelendpoint. No APIcall/GSCsubmission/taskedit, allthreeautomationhashes unchanged. No extraSSR/fullsuite/framework/dependency/newpage. Finalarchive is docs-onlypush, no seconddeployment. Historical noauthorization/notdeployed statements below describe initiallocalstage and are superseded by this completion, not retrospectively rewritten into onlineevidence. Next existingobservations require session/export/source; no automaticfurtherdevelopment/APItest. Registry evidenceindex, historicalcontrolstate/lockpreserved.

Release continuation: user explicitly authorized push/production after localacceptance. No runtime changes since acceptedb0d94ad. Originalreviewer rebinds exact docs-only descendant release, reusing unchanged fourpageSSR, then GitHub-first fresh exactremote/cleanSHA single guardedbuild/deploy and maximum7targetproductionGET. No APItest/newscope/GSC/tasks. Historical noauthorization/notdeployed statements below describe the earlier stage, not current authorization. Completion will record realdeployedSHA/version/time and originalevidence.

[Scope/acceptance](../operations/contracts/PIVOT-15.md): official Qwen4MaxPreview documentation now ends its preview November25 **10:00 UTC+8**, not24:00. Controller checked at02:14:45UTC/10:14:45Shanghai after publishedend. Correct summary/status/pricingnote/notice and derivedQwencomparison consistently: officialannouncedperiodended, actualAPIavailabilityunverified. No API call/shutdownclaim. Refresh only trulychecked Qwensource/quote/contentdates toNov25; preserve everyothermodel/price/numericbenchmark/URL/metadata. Inventory58/24/22 unchanged, no newproductionQwen4Maxprofile, GSC/taskchange, logic or timer. Source's remainingfuturetense does not establish actualavailability eitherway.

Fivefrozenchecks, one4pageSSRperrole, no server/framework/fullsuite/separatetypecheck. Explicitnewreleaseauthorization absent: localfixedcandidate+independentacceptance only, stoprelease-ready; no push/build/productionrelease or enablement. Subsequentrelease requiresuserapproval and fullGitHub-first exactSHA procedure. Historicalstate/lock and originalevidence retained.

Implemented on local candidate `b0d94ad53e817dbf7d4c75b8d4c7555b825fe17e`; independentfivegroupsPASS in one4pageSSR. Summary/status/pricingnote/sharednotice and existingQwenpairverdict use endedofficialperiod10:00UTC+8 withactualAPIavailabilityunverified. Qwenaccess/contentdates genuinelyNov25, otherrecords/metadata/prices/Argon unchanged,58/24/22sameinventory and sixgenuinelyaffectedlastmodsNov25. Developer temporaryprobeinitialcompileerror retained, oneactualfourpagerenderPASS; no runtimefailure. Controller directly retrievedownerpage, but no rawfile/hash retained; this limitation is explicit inreviewerhandoff. See [completion](../operations/evidence/PIVOT-15/completion.md) and [independentoriginal](../operations/evidence/PIVOT-15/qa-original.json). NoAPI/build/typecheck/server/push/deploy/GSC/taskactions. Implemented and localaccepted only, **NOT productionenabled**; registry release-ready evidence not formalhistoricalstateoverride. Nextaction requires explicit userauthorization forpush/release, not automatic; future sameSHA GitHub-firstgates and actualtargetedproductionacceptance stillmandatory.

## Authorized consistency repair — PIVOT-14 (2026-11-24)

Execute only [PIVOT-14](../operations/contracts/PIVOT-14.md). Four observed problems: historical Carbon4.0 row lacks existing profile link; Carbon profile falsely lacks benchmarkcoverage; genericGPT/Gemini duplicates new currentpair while directory names historical pair; Qwen editorial24/sourcecheck12 poorly distinguished. Fix row/profile mutual links and scoped60.4High sample statement; Google November10 #1claim separately attributed/notreproduced. Keep all historicalscores/cost/config/date/provenance and4.1warning. Restore genericpage to historical GPT5.2/Gemini3.1ProPreview API metadata/H1/body, with one short currentpairsummary/link to dedicatedAstra/Carbon, preserving exactURL/selfcanonical/historicaldata. Distinguish Qwen contentupdatedNovember24 from officialsourcecheckedNovember12; never change sourceaccessdate without actualverification or retire beforeNovember26 00:00UTC+8. Dates are provenance, not freshnessdecoration.

58URLs/24profiles/22comparisons unchanged, no newpages. No threewayupgrade, bulkmodeltitles, products/subscriptions, bestrewrite,4.1ingestion or GSC/taskwrites. KeywordDR/KD estimates are not deterministic ranking gates; semantic consistency and nonduplicated exact-model content justify this repair without newkeywordresearch. Six frozen checks, one6pageSSR perrole, one pushedsameSHA guardedbuild/release, at most8productionGET; reuse unmodifiedprice/source evidence. ProductionstillGitHub-first; documentationarchive not another release. OriginalNovember25GSC andNovember26Qwen reviews unchanged; no expandedautomaticwrites.

Delivered on pushed/deployed release `09dd0ddccbab1dd8c46c27093035412b19c95da5`, Cloudflare `81d5bc77-cd3b-49ba-a4ec-7b4e322700c5`. Developer sixgroupsPASS in one6pageSSR. Independent sixgroupsPASS after artifact-only correction of a wording assertion, with originalFAIL retained and no rerender/runtimefix. One necessary guardedbuild/TypeScript and exactremote/clean-tree/artifact gatesPASS. Independent production15assertionsPASS, exactly8GETall200; sixcompletebodies/metadata match acceptedSSR, actualSHA/version and58uniqueURL/date set confirmed. Observed online **November24,2026 16:12:47.180–16:12:50.077 Asia/Shanghai** (`08:12:47.180Z–08:12:50.077Z`), not exacttraffic-switch time. Five runtimefiles only; sitemap dates alreadyNovember24 unchanged, no inventedlaterdate. See [completion/evidence](../operations/evidence/PIVOT-14/completion.md).

This resolves PIVOT13's historical Carbon no-profile follow-up. Carbon High60.4%/USD9.22 links to its model; coverage/profile returnlink and separate ownerNov10#1claim remain historical4.0, four-row sample not full/current rank. No numericalfacts/sourceaccessdates changed; Qwen contentupdated24 vs officialchecked12 explicit. GenericGPT/Gemini nowhistorical exactpair, currentdedicatedpage not duplicated. Actual queryrank/traffic/cannibalization impact unmeasured: noGSC/keywordstudy performed or rankingpromise. Three automationfilehashes unchanged; existingNov25GSC/Nov26Qwen observation scopes retained and thisrepairtime not silently added. No newpage/dependency/migration/flag/account work, no threeway/bulkTitle/product/4.1expansion. Finalarchive docs-onlypush without rebuild/deploy; nextscheduled observation depends on session/export/source and loginhand-off, furtherdevelopment needsauthorization. Historicalformal state/lock remains preserved, registry evidenceindex only.

## Authorized bounded Gemini publication — PIVOT-13 (2026-11-24)

Follow [PIVOT-13](../operations/contracts/PIVOT-13.md): exactly two model profiles (Gemini4Argon/Carbon) and two comparisons (Argon/Carbon, Astra/Carbon),58URLs/24profiles/22comparison pages. Reuse static existing directories and pricing, no bulk expansion or new product/tool/benchmark. A profile needs linked comparisons, exact version/channel/date sources and an honest selection judgment, not invented scores.

The submitted plan requires factual corrections:51→54 was3newURLs, not6. Carbon's October28 restricted announcement is historical: the owner November10 launch makes the ordinary model available to developers/consumers; Fairwind restrictions concern cyber variants. Argon Cloud GA is October13; avoid transferring Cloud release/status to all channels. Both Gemini Developer API Standard introductory input/output/cacheUSD2/10/.10 perM throughNovember30 become4/20/.20 fromDecember1; publish both dated schedules with actualNovember24 access, no invented cutoff timezone or universal Cloud rate. Titles stay evergreen. Shared1,048,576-token context is not independent1Minput+1Moutput; default sync65,536 and long-decode constraints remain explicit. No new quality leaderboard/score or consumer entitlement promise.

November24 is before Qwen preview's scheduledNovember25 24:00UTC+8 (=November26 00:00) retirement: retain future-tense status, add existing replacement links, keep URL200. Existing retirement review remains; no clock-driven status engine/task edit. CursorBench detail receives dedicated4.0historical metadata, no catalog-count leakage and three methods FAQ, preserving all4.0numbers/provenance/4.1warning. Do not rewrite best pages or ingest4.1results. Eight frozen checks, one scopedSSR per role, unchanged evidence reuse, one necessary GitHub-first pushed-SHA build, maximum11independent production requests. NoGSC/task/submission/DB/account/payment work. Future dated price/retirement verification depends on official sources; no automatic broad implementation. Completion follows accepted production evidence.

Delivered on pushed candidate `f1788a963d02934e3200baa7109315e72329f94b`, Cloudflare `1edd7cbd-8ed4-4cf3-8bc6-e1edc5e44bc7`. Independent eight-group candidate acceptancePASS; one necessary guarded build/TypeScriptPASS and exact GitHub-first fresh remote/clean-tree/artifact gatesPASS. Production21assertionsPASS using exactly11GETs, all200: actualSHA/version, nine complete accepted rendered bodies/metadata,58URLs and lastmods. Confirmed online **November24,2026 11:28:38.746–11:28:44.680 Asia/Shanghai**, not an exact traffic-switch timestamp. Four new pages only;24profiles/22comparisons. No4.1ingestion, best changes, DB/migration/flag, GSC or task actions. See [completion](../operations/evidence/PIVOT-13/completion.md) and [original production evidence](../operations/evidence/PIVOT-13/qa-production-original.json).

Original developer/QA probe diagnostics are preserved, not retrospectively markedPASS. Developer performed initial scoped14routeSSR plus one real affected-page guard retry; reviewer performed one12routeSSR with artifact-only diagnostic corrections. Qwen final replacements were source-checked by developer then rendered by independent QA. Historical Carbon configuration still has no bound profile link despite the new ordinary-model profile: wording is a low-severity follow-up, not automatic new work. Existing November25 GSC and November26 retirement reviews retain their previous scopes/schedules; this repair did not add four newURLs or its recrawl timestamp to a prompt. December1 pricing merits an official recheck; no new task or date-driven engine introduced. Final archival is a docs-only commit/push, no repeat build/deployment. Historical control state remains unchanged; registry is evidence index only.

### Authorized GSC task follow-up — PIVOT-13 four-page batch (2026-11-24)

User separately authorized adding this release's four new pages and production time to the existing **November25,2026 Wednesday10:00 Asia/Shanghai** GSC review, preserving every old item, with documentation commit/push only. Updated `pairvu-gsc` through the app automation action and verified ACTIVE/exact persisted prompt. Id/kind/name/thread/creationtime/schedule unchanged; previous9,153characters retained verbatim as suffix. Update recorded **November24 13:24:40.449 Asia/Shanghai** (`2026-11-24T05:24:40.449Z`), task update time, not production time. No new task, live GSC access/submission, development, application tests or production release.

First-publication batch **November24**, denominator4: `/models/gemini-4-argon`, `/models/gemini-4-carbon`, `/compare/gemini-4-argon-vs-gemini-4-carbon`, `/compare/gpt-6-2-astra-vs-gemini-4-carbon`. Release inventory58URLs/24profiles/22comparisons; retain45/51/54historical batches andCSV without replacing denominators. No inspected GSC baseline exists for these four: unknown/uninspected, not zero/unindexed merely because newly published.

Use release `f1788a963d02934e3200baa7109315e72329f94b`, Cloudflare `1edd7cbd-8ed4-4cf3-8bc6-e1edc5e44bc7` and [original production evidence](../operations/evidence/PIVOT-13/qa-production-original.json). Confirmed online **November24 11:28:38.746–11:28:44.680 Asia/Shanghai** (`03:28:38.746Z–03:28:44.680Z`). Conservative post-release crawl threshold is window-end **11:28:44.680**, not exact traffic-switch time; final preupload gate11:26:41.781 (`03:26:41.781Z`). Gate-to-confirmation observations/timezoneunknown are indeterminate.

Append fourURL discovery/crawl/index table: actual check time, Google recognition/discovery, referring sitemap/pages, original lastcrawl/timezone and postrelease determination, fetch/crawl-indexpermissions, indexstate/reason and both canonicals. Missing firstdiscovery/firstcrawl stays unprovided, never substitute lastcrawl. Report actual coverage and separate discovered/crawled/indexed counts outof4; unknown not zero, no extrapolation or refreshed indexedHTML claim without evidence. Preserve priorities: second-stage four highest, Haiku continuing-indexing, Astrarepairs,GPTsix,bothbest,Neonthree,otherupdates,sitemaperror,performance and expansiongates. Sitemap discovery count not index count; observe current inventory58 without rewriting older errors or claiming Googlebot recovery.

Read-back automationfileSHA256 `4de4988d041ef73acbf47a2c0819e6ac50bfd34b0dd9aa98958544495503cb6d`; promptSHA256 `1d7d55d63dc1ff90d27fad4efb2c3bd97c1bf7ea97d19e84447c07dffab98acb`; newprompt10,735characters. Previous no-task-change assertions describe runtime release, not this separately authorized follow-up, which supersedes pending batch-addition statements. Next automatic action existingNovember25report, dependent on session/export. Login handed to user; missingfields PARTIAL/BLOCKED; request fourURLinspectionrecords plus sitemapstatus/readtime/discoveredcount if unavailable. No realtimeURLtest, ordinaryHTTP/contentregression, indexingrequest, sitemapresubmission, validationclick, automaticfix/development/newtask. November26Qwen review and December1unscheduled-pricing followup unchanged.

## Authorized minimal repair — PIVOT-12 (2026-11-23)
<!-- Historical delivered section; current scope is PIVOT-13 below. -->

Only clarify the existing CursorBench4.0 historical snapshot on its detail, benchmark hub, leaderboard and Haiku/Opus comparison section. Official Cursor page checked November23 now shows4.1, released November18 with modified instruction-following tasks and increased agent time. Preserve every4.0 number/configuration and November16 collection date; no4.1 score ingestion or cross-version ranking. Preserve metadata/URLs and54URL inventory; advance only four genuinely edited sitemap lastmods. See [frozen scope and six acceptance checks](../operations/contracts/PIVOT-12.md).

Publish a small factual JSON transcription with immutable original Git catalog/review references, linked alongside the current official methodology. Original temporary raw owner captures are unavailable: distinguish retained Pairvu data from an official archived page, and November23 packaging/provenance check from November16 collection. Do not manufacture archive authenticity or a recent source check for old results. No new HTML/page, GSC/task operation, model/API/payment/DB work or unrelated repair. One developer and independent reviewer; focused SSR/unchanged counterexample, one necessary pushed-SHA production build, at most7 productionGETs. User authorizes this minimal repair and production; next automatic action is bounded implementation/acceptance/release, not4.1 expansion. Existing November25GSC review remains separately scheduled.

Delivered and publicly enabled on pushed release `9ad36381b2140c647c0144e2d99dc266b525e5ae`, Cloudflare `9fe9ce87-9495-4db1-94dd-7cc21b5b1d7d`. Independent candidate21assertionsPASS across all six frozen groups; independent production12assertionsPASS using exactly7GETs, all200. Four complete page bodies/metadata, historical numeric rows, public JSON and54URL sitemap match the accepted candidate. Confirmed online **November23,2026 10:39:01.868–10:39:05.240 Asia/Shanghai**, not an exact traffic-switch timestamp. Only the four edited sitemap lastmods advanced. No4.1 scores, new HTML pages, migrations, flags, GSC or task edits. See [completion and remaining items](../operations/evidence/PIVOT-12/completion.md).

Actual deployment deviated from the planned one build: an extra command separator was rejected before build; the first correctly guarded build passed but stopped before upload because the existing Cloudflare token was not exported. Loading only that existing key into the child environment and retrying the unchanged guarded command on the same pushed SHA necessarily rebuilt: **two successful builds, one upload**, with fresh remote/clean-tree/artifact gates. No new credentials, runtime/tool change or expanded testing. Original developer source-slice assertion failure and structural-only correction remain archived. Final evidence/document push is not another deployment. Historical controller lock/state is preserved; registry completion is an evidence index, not a formal lifecycle override. Existing November25 10:00 GSC review remains automatic, dependent on session/export;4.1 content requires separate authorization.

## Latest delivered bounded publication — PIVOT-11 (2026-11-19)

The user requests the attached Neon/MAI plan be verified and implemented, and explicitly authorizes independent acceptance followed by commit/push and production. Follow the [frozen PIVOT-11 contract](../operations/contracts/PIVOT-11.md). Add exactly `/models/gemini-4-neon`, `/compare/gemini-4-neon-vs-claude-opus-5-5` and `/models/mai-code-2-flash`:54URLs/22profiles/19catalog pairs plus one existing three-way page. No reverse page or fourth MAI Code2 profile. Reuse catalog-derived directory/pricing entries; add a labelled Code2 pricing reference and small sourced Opus/Gemini3.1 crosslinks. The existing GPT/Gemini current Astra/Carbon pair and metadata stay unchanged, with at most a Neon alternative paragraph. Both completed best pages stay untouched.

The attachment is not safe verbatim. Checked Google docs publish Neon's1,048,576 unified context/65,536 synchronous output/long-decode limit, March2026 cutoff and implicit-only caching. Google publishes comparative results including Opus5.5, but a shared table is not proof of matched harness/settings; include a small attributed reported-results table and specific limitations, no winner or composite score. Opus5.5 already has verified1M context and native Claude pricing. Gemini API Standard lists Argon/Carbon December1 rates; Copilot footnotes must not replace native API pricing. Microsoft card publishes Flash1,050,000 context/922,000 input/128,000 output; Copilot promotional token-to-AI-credit rates are channel-specific, not general Foundry API quotes. Microsoft's98%/40% aggregate belongs Code2, not Flash. Correct the mixed-cache arithmetic and separate vendor claims from independent verification. Every new material fact has exact source/channel/mode and actual November19 access date.

MAI Flash has a substantive inline Code2-versus-Flash comparison anchor linked from pricing; it does **not** gain a dedicated /compare URL in this three-page scope. Report this remaining coverage gap explicitly: the existing per-model dedicated-comparison scaling gate is still unmet. Do not label the graph orphan-free, add a fourth page, or infer scaled publishing authorization. Keyword-difficulty/reference-domain estimates are not deterministic ranking guarantees or release gates.

One developer and separate independent reviewer; ten frozen targeted checks, existing temporary SSR probes, no new framework/local service/full suite/extra build. Only the necessary build of the accepted, freshly verified pushed release precedes production. At most9 production HTTP requests; exact candidate/platform identity and actual public content required. No subscriptions/accounts/DB/feature work, outreach, new benchmark pages, GSC action or task update. Original November25 review stays intact. Completion must distinguish candidate acceptance from production acceptance; follow-on work needs separate authorization.

Delivered and publicly enabled on pushed release `1c75215f34051750412d22bde0b290a4a9b99844`, Cloudflare `79a45734-e3e9-4d2f-826c-a7f66407bde8`. Independent candidate10checksPASS; one necessary production build/TypeScriptPASS and fresh exact-remote/clean-tree/build-SHA/artifact gatesPASS. Independent production19checksPASS using exactly9HTTP requests, all200: exact health identity, seven complete page bodies/metadata/canonicals/robots matching accepted SSR,54unique sitemap URLs and affected lastmods. Confirmed online **November19,2026 23:52:11.550–23:52:14.513 Asia/Shanghai** (15:52:11.550–15:52:14.513Z), not an exact traffic-switch timestamp. Final pre-upload gate15:50:16.350Z. See [completion and remaining items](../operations/evidence/PIVOT-11/completion.md), [original independent production report](../operations/evidence/PIVOT-11/qa-production-original.json) and [release record](../operations/evidence/PIVOT-11/release-record.json).

No runtime defect was found. Original developer and independent-review probe-path/fixture diagnostics are preserved; only structural fixture corrections were rerun, with one SSR invocation per role. Both best files/one-best rendered counterexample, all20 old model records and metadata, CursorBench4.0 and the exact GSC automation hash were retained. No accounts/processes/test assets, migration or feature activation. Final evidence/document archival is a separate commit/push, **not another production deployment**. Flash still lacks a dedicated comparison. At runtime delivery, new-page discovery/crawl/indexing had not been checked or added to the existing task; the separately authorized task-only follow-up below now adds that batch without inspecting GSC. No automatic scale-up or excluded follow-on implementation.

### Authorized GSC task follow-up — PIVOT-11 new batch

The user separately authorizes adding the three new pages and production time to the **existing November25,2026 Wednesday10:00 Asia/Shanghai** GSC review, preserving all prior checks and updating/pushing documentation only. Updated `pairvu-gsc` through the app automation action and read back ACTIVE. Id, kind, name, target thread, creation time and schedule are unchanged. The entire previous7,511-character prompt remains verbatim as a suffix; second-stage four-page highest priority, Haiku continuing-index checks, Astra repairs, GPT six-page batch, both best recrawls, other edited pages, sitemap anomaly, performance and expansion gates are retained. The app recorded the update at **2026-11-19T16:00:41.917Z (November20 00:00:41.917 Asia/Shanghai)**; this is a task-update time, not a production deployment time.

Add one first-publication batch **November19,2026**, denominator3: `/models/gemini-4-neon`, `/compare/gemini-4-neon-vs-claude-opus-5-5`, `/models/mai-code-2-flash`. The release inventory is54URLs/22models/20comparison pages (19pairs plus one three-way); retain all old45/51URL batches and CSV records unchanged. These three URLs have no inspected GSC baseline: mark unknown/uninspected, not zero, unindexed or discovered merely because published.

Use pushed release `1c75215f34051750412d22bde0b290a4a9b99844`, Cloudflare `79a45734-e3e9-4d2f-826c-a7f66407bde8` and [original production evidence](../operations/evidence/PIVOT-11/qa-production-original.json). Confirmed online **November19 23:52:11.550–23:52:14.513 Asia/Shanghai**, or **2026-11-19T15:52:11.550Z–15:52:14.513Z**. Use confirmation-window end23:52:14.513 as the conservative post-release crawl threshold, not an exact traffic-switch timestamp. Final pre-upload gate was23:50:16.350 (15:50:16.350Z); gate-to-confirmation observations are indeterminate.

For each URL report observation time; Google recognition/discovery; referring sitemap/pages; raw last-crawl time/timezone; whether demonstrably after publication; fetch and crawl/index permissions; indexing status/reason; user-declared and Google-selected canonical. Confirm GSC timezone before comparing. No record means no data; unknown timezone or release-window overlap means indeterminate. Do not invent first discovery/crawl times from the last crawl; absent crawl/canonical fields stay unknown/not applicable as appropriate. A later crawl or indexed status alone does not prove revised text in Google's stored HTML. Summarize discovery/crawling/indexing separately, including actual3URL inspection coverage; unknown is not zero and samples do not establish whole-batch rates. Read only sitemap status/last-read/discovered count against the then-current documented inventory (this release54), retaining the older HTTP-error history without asserting Googlebot recovery.

Append this batch after the original report priorities, not instead of them. Original review proceeds automatically subject to the existing GSC session/permissions; login is handed to the user. If unavailable, request these three URLs' inspection exports with discovery/referring sources, last crawl/timezone, indexing reason, permissions and both canonicals, plus sitemap status/last-read/discovered count; unverified parts remain PARTIAL/BLOCKED. No live URL tests, ordinary HTTP/content checks, index requests, sitemap resubmission, validation clicks, new task, development, testing, automatic repair or production release. Flash's dedicated-comparison gap and expansion gates remain unchanged.

Read-back task-file SHA256 `f610a5ae5d214f79c84f83a7424e486b0a4d7deab45650f10e489893c217b9ae`; decoded prompt SHA256 `0e3312e2ca881be415eef083760b5ca745a39527f2bc72e58608e84356ffbdc5`. The earlier unchanged-file hash describes the completed runtime release; this is a separately authorized prompt update, not a fresh GSC result. Only this roadmap, the existing PIVOT-11 completion document and task registry change in Git; no production evidence is rewritten or redeployed.

## Completed first stage — PIVOT-10 (2026-11-19)

Only optimize existing `/best/chinese-models` and `/best/open-source-models` under [frozen contract](../operations/contracts/PIVOT-10.md). Chinese-model content answers vendor, exact deployment/API route, native specs, mode/region-qualified price and practical choices; open-source content answers exact license/commercial clauses, downloadable weights, self-host constraints and explicitly assumed cost arithmetic. Tables, FAQs and eight description sentences differ. Every license/price cell links to the exact official source and access date; unknown remains unknown, not free. No blanket license claim, fabricated benchmark winner or invented GPU requirement.

Preserve both URLs, complete metadata/Title/H1/canonical/robots and all eight model links; retain/add the pricing link. Only these two sitemap lastmods advance to November19; total stays51URLs/20model profiles/18two-way plus one three-way comparison. Header has one checked date; individual sources own dates, without an aggregate conflicting range. Local best-only facts may be added; global catalog, SourceList and pricing behavior stay unchanged.

Licenses are not interchangeable: DeepSeek/GLM MIT; three Qwen models Apache-2.0; Kimi Modified MIT with >100M MAU OR >USD20M monthly-revenue brand display; Qwen3.8-Max includes its display threshold plus a separate commercial-license gate for qualifying MaaS/AI Work Assistant businesses over USD50M aggregate affiliated revenue in12months; MiniMax M2.1 adds commercial UI branding. Full linked terms control; publication is not commercial legal clearance. Prices reuse existing catalog/FX and verified exact-model billing conditions, not successor rates.

Independent exact-candidate acceptance precedes authorized GitHub-first same-SHA production, one necessary build and at most4 production HTTP requests. No new pages, Carbon/profile/products/best/benchmark expansion, flagship rewrite, feature/dependency/account/DB work, generalized test framework, whole-site regression, GSC access/submission or task edit. Original November25 Wednesday10:00 Asia/Shanghai read-only GSC review remains; later development requires new authorization.

Delivered and publicly enabled on pushed release `6b4ac095d239c0218be83f7fa9ac91b0700c79d1`, Cloudflare `846effe2-aa62-4922-8262-895e8de935d2`. Independent fixed-candidate10checksPASS; one necessary production build/TypeScriptPASS; fresh exact-remote/clean-tree/build-SHA/artifact gatesPASS. Independent production9checksPASS using exactly4HTTP requests, all200; health identity and complete two-best/pricing HTML and metadata match accepted SSR. Confirmed online **November19 14:18:40.334–14:18:43.878 Asia/Shanghai**, not an exact traffic-switch timestamp. All eight user criteria passed; original reports, probe diagnostics, hashes and remaining facts are in [completion](../operations/evidence/PIVOT-10/completion.md). Inventory51URLs unchanged by exact-candidate local proof, not a fresh GSC claim. Three old-model hosted rates remain unknown; DeepSeek parameter count and GLM maximum context are explicitly not established in cited cards. MiniMax owner approximations and weights config position limits have qualified labels, not estimated hosted limits. No migration/flag required, no persistent assets created.

The original GSC task file hash remained8593f835c827583774f97549a0c9c7bafa034170030445007ea2ffae3b807f33. No GSC access, submission or task update. Next automatic action remains November25 10:00 read-only review, dependent on session/export. Documentation/evidence archival is a separate push without another deployment, build or QA. No excluded follow-on development starts automatically; new scope requires user authorization.

### Authorized GSC task follow-up — 2026-11-19

After PIVOT-10's completed production release, the user separately authorized adding its two existing best pages and production-confirmation time to the existing November25 GSC review, updating existing documents and pushing them only. Updated `pairvu-gsc` through the app automation action and read back ACTIVE. Id, name, target thread, creation time and Wednesday10:00 Asia/Shanghai schedule are unchanged; next review **November25,2026 10:00**. The entire previous prompt remains an exact suffix: second-stage four-page priority, Haiku continuing-index checks, repaired Astra pair, six-page GPT batch, other changed pages, sitemap anomaly, performance and expansion gates are all retained. No new task or actual GSC access/submission, development, application test or production deployment.

Append a post-update recrawl table for `/best/chinese-models` and `/best/open-source-models`. Both remain in the original November11 first-publication batch; no new batch or reset of release history/denominators. Their November16 CSV historical last-crawl baselines are **November12 23:53:25** and **November13 15:37:07**, respectively, in the original unconfirmed GSC display timezone. Retain that CSV and also show a later already-recorded baseline if available; do not call either a fresh result.

The update's pushed release is `6b4ac095d239c0218be83f7fa9ac91b0700c79d1`, Cloudflare `846effe2-aa62-4922-8262-895e8de935d2`. Existing [production evidence](../operations/evidence/PIVOT-10/qa-production-original.json) confirms both pages online **November19 14:18:40.334–14:18:43.878 Asia/Shanghai** (`2026-11-19T06:18:40.334Z–06:18:43.878Z`). Use the confirmation-window end, **14:18:43.878**, as the conservative post-update crawl threshold, not as an exact traffic-switch time. Final pre-upload gate was **14:16:14.597** (`06:16:14.597Z`); observations inside the gate-to-confirmation window are indeterminate.

For each page read only the GSC indexed-version inspection: previous/current last crawl, advancement, whether demonstrably after this update, indexing status/reason, fetch result, crawl/index permissions and both canonicals. Confirm/convert GSC timezone first; unknown timezone/window overlap means indeterminate, absent records mean no data. A later crawl or indexed status alone does not prove the new tables/licenses/FAQ are in Google's stored HTML; without actual stored-HTML evidence report content refresh unverified. Keep existing report priority and add this table. No live URL tests, ordinary HTTP/content regression, indexing request, sitemap resubmission or automatic fix.

Read-back automation-file SHA256 `a6774b96145227fe13c47109e063863431f0ae215dfa1e582e4b0ede2485a34f`; prompt SHA256 `0e5208acac037786e09bd4ff547083ce55dacf6241f9ebef20c6166bdc6c89ae`. Earlier unchanged-hash assertions describe the runtime release and remain historical, not this separately authorized task edit. Next action is the existing automatic November25 review, dependent on an authenticated session or current exports; login is handed to the user, unavailable fields PARTIAL/BLOCKED. Documentation is committed/pushed without any production release or new QA task.

## Previous single-page update — PIVOT-09 (2026-11-19)

Execute only [PIVOT-09](../operations/contracts/PIVOT-09.md): `/compare/gpt-vs-gemini` gains a current GPT-6.2 Astra / Gemini4Carbon API section, conditional USD pricing, explicit unified-context/default-output semantics, official links and November19 checks. Title becomes `ChatGPT vs Gemini: API Pricing, Context and Limits | Pairvu`; H1/canonical/URL remain. Preserve GPT5.2/Gemini3.1ProPreview facts, vendor quality and SWE evidence below as clearly historical. Do not transplant historical scores or imply API specs establish consumer subscription access or a quality winner.

Only its renderer, page-specific catalog snapshot and target sitemap lastmod may change. Carbon does not enter the published model catalog and gets no new profile. Inventory remains51URLs/20models/19comparisons. Other pricing/leaderboard/profile facts and source dates stay unchanged. Independent fixed-SHA targeted acceptance and one unchanged core-page counterexample precede GitHub-first same-commit production release; production check is bounded to three requests. No new page, feature, benchmark, dependency, account/API/Stripe/DB work, framework, general regression or extra build.

Pre-change GSC inspection: October20–November16 Web reported0clicks/0impressions for this exact URL, no query rows; no ranking/demand inference. URL indexed, both canonicals self, last crawl November13 15:50:45 (display timezone unconfirmed). The existing November25 Wednesday10:00 Asia/Shanghai read-only task remains unchanged; no new task, GSC access or repeated submission in this release. Verified delivery results follow below. Subsequent development requires separate authorization.

Delivered on pushed candidate `017c97afeaf9bd945b481b9543a7cd39210d0949`, Cloudflare `1c97350f-1b8d-4f5b-84e2-9ae0e60dca49`. Independent candidate10checksPASS, one necessary build/typecheckPASS, GitHub-first exact remote/clean-tree/artifact gatesPASS. Independent production7checksPASS using exactly3HTTPrequests, all200; target and unchanged Claude/Gemini body/metadata matched accepted SSR. Confirmed online **November19 00:34:50.824–00:34:52.476 Asia/Shanghai**, not an exact traffic-switch claim. Use confirmation-end as conservative recrawl threshold only once GSC display timezone is established. See [completion/evidence](../operations/evidence/PIVOT-09/completion.md). No migration/flag needed; publicly enabled;51/20/19 unchanged. Original GSC task file hash remained8593f835c827583774f97549a0c9c7bafa034170030445007ea2ffae3b807f33. Indexing/revised stored HTML and the earlier sitemap-ingestion error remain observation items; no resubmission/task edit. Documentation archival is a separate push without another deployment, build or QA task. Further development does not proceed automatically.

## Previous authorized repair — PIVOT-08-FIX (2026-11-18)

Only repair P0/P1 from the accepted review: two existing Astra comparison pages receive pair-specific workload guidance; GPT-5.2's comparison table gets sourced exact fields (maximum input explicitly not separately stated, maximum output128,000, cutoff2025-08-31, cached inputUSD0.175/M and text/image input→text output); related comparison anchors in the existing shared model-profile renderer use current titles/model names rather than slugs, retaining every destination. Preserve all URLs,51/20/19 inventory, metadata, published dates, original source dates, Sol comparison copy, benchmark results and already-present GPT6 Astra cloud availability text. Same output caps are not evidence of equal quality; larger context is not maximum input. Price comparisons are scoped to context/speed/billing mode and never a universal migration recommendation.

Execute [PIVOT-08-FIX's frozen contract](../operations/contracts/PIVOT-08-FIX.md) with original developer and independent reviewer, exact candidate, bounded SSR/one unchanged counterexample, one necessary pushed-commit build, and at most6production requests. No new pages/framework/API/account/DB/dependency work, no GPT/Gemini retarget in this repair, no GSC interaction or automation update. The original November25 Wednesday10:00 Asia/Shanghai observation and the previously recorded sitemap error remain pending, not presumed resolved. Current authorization permits this repair's commit/push/release only; no next development stage starts automatically.

Delivered and publicly enabled on exact pushed candidate `732f09f289fc6e29798fb32434abac583663b6c0`, Cloudflare `4f3a7c47-c142-49b1-a5fd-eb326db96120`. Independent candidate acceptance passed12checks; one necessary production build/typecheck passed. The first upload stopped because the existing Cloudflare token was not exported. Reusing the same successful build required a fresh remote/clean-tree/build-SHA/artifact-digest/lock check; no second build, release-tool change or new credential/permission. Independent production acceptance passed16checks using exactly6HTTP requests, all200, confirming the actual SHA/version and five complete rendered pages at **2026-11-19 00:04:23–00:04:25 Asia/Shanghai**. This is an online-verification window, not a fabricated traffic-switch timestamp. Official source checks retain November18; first-publication, sitemap dates and51/20/19 inventory are unchanged. Original diagnostics and accepted reports are preserved in [completion and release evidence](../operations/evidence/PIVOT-08-FIX/completion.md).

GSC was not opened or resubmitted; the existing task configuration's SHA256 is identical before/after. Next action is the unchanged automatic November25 10:00 read-only review, dependent on an authenticated session or export. When distinguishing recrawls of this repair from the earlier November18 publication, use the above production-confirmation window; a subsequent crawl alone does not prove the revised text is indexed. The sitemap ingestion error and Google indexing remain observations, not repaired by this content release. GPT/Gemini flagship retargeting and all new-page work require separate authorization. No further development, testing or production deployment proceeds automatically; documentation/evidence archival is a separate docs-only commit/push.

### Authorized observation follow-up — 2026-11-19

After the completed runtime release above, the user separately authorized only updating the existing November25 GSC task and documentation, then committing/pushing documents. Updated `pairvu-gsc` through the app automation action and read back ACTIVE, with identical id/name/thread and Wednesday10:00 Asia/Shanghai schedule. **The previous prompt is retained in full**: second-stage four-page priority, Haiku continuing-index observation, six-page November18 batch, other edited pages, sitemap-ingestion error, performance and expansion gates are unchanged. No new task, GSC access/submission, development, application test or production release.

Add a repair-recrawl table for `/compare/gpt-6-2-astra-vs-gpt-6-astra` and `/compare/gpt-6-2-astra-vs-gpt-5-2`. Use the existing [independent production record](../operations/evidence/PIVOT-08-FIX/qa-production-original.json): confirmed online November19 **00:04:23.431–00:04:25.880 Asia/Shanghai** (`2026-11-18T16:04:23.431Z–16:04:25.880Z`), release `732f09f289fc6e29798fb32434abac583663b6c0`, Cloudflare `4f3a7c47-c142-49b1-a5fd-eb326db96120`. The conservative post-repair threshold is the confirmation-window end, **00:04:25.880**, not the November18 first-publication threshold or an invented exact traffic-switch time. Last pre-upload gate was November19 00:01:49.278 Asia/Shanghai; observations within the release/confirmation window remain indeterminate.

For each page, report the previous last crawl (unknown if absent), new last crawl, whether advanced, whether demonstrably after this repair, current indexing reason/fetch/index permissions and both canonicals. Confirm the GSC time zone before converting/comparing; otherwise mark indeterminate. Keep both URLs in their original November18 batch without resetting publication dates. A later crawl or indexed status does not prove the revised text is in Google's stored HTML; without that evidence mark the content-refresh result unverified. No live URL tests, HTTP/content regression, indexing request or automatic repair.

Read-back task-file SHA256: `8593f835c827583774f97549a0c9c7bafa034170030445007ea2ffae3b807f33`; decoded prompt SHA256: `da5803025fcb4e05638536cf29167233a713171f937a17dea6df632167f24651`. The earlier unchanged-hash assertion describes the runtime release, not this separately authorized prompt update. Next action: the **existing November25,2026 10:00** read-only report runs automatically, dependent on an authenticated property session or current export. Login/CAPTCHA is handed to the user; unavailable records are PARTIAL/BLOCKED, not inferred from production HTTP. No further development or deployment is authorized.

## Previous authorized delivery — PIVOT-08 (2026-11-18)

The user authorizes one bounded GPT-family publication, replacing the old no-new-pages constraint only for the following six URLs: `/models/gpt-6-2-astra`, `/models/gpt-6-2-sol`, `/models/gpt-6-astra`, `/compare/gpt-6-2-astra-vs-gpt-6-2-sol`, `/compare/gpt-6-2-astra-vs-gpt-5-2`, and `/compare/gpt-6-2-astra-vs-gpt-6-astra`. Target inventory is **51 URLs / 20 model profiles / 19 comparisons**, not permission for bulk expansion. Model, pricing, comparison and leaderboard directories reuse their existing catalog. Preserve GPT-5.2 and link its successor; no deletion or redirect. No `/best/ai-models`, `/products` page, new benchmark, calculator, general comparator, crawler, paid service, dependency, account or database work. No universal first-place claim or fabricated benchmark. This section supersedes historical current-scope counts below; dated delivery and GSC evidence remain unchanged.

Official model and pricing documents were checked November 18. All three models have a1,050,000-token context,922,000 maximum input and128,000 maximum output. Standard short-context input/output USD per million: GPT-6.2 Astra8/40, GPT-6.2 Sol2/10, GPT-6 Astra10/50. **More than272,000 input tokens changes the full request's input/cache rates to2x and output to1.5x**; it is not output2x or a surcharge only on excess tokens.400K uncached input plus10K billed output costs$7.00/$1.75/$8.75 respectively before tools/cache writes/taxes. Batch/Fast and6.2 Ultrafast use the applicable context rate; Ultrafast's March1,2027 change is Pacific time. Astra6.2 input/output are20% less than Astra6, but cached-read is60% less. Equal context/output caps do not establish equal quality or speed. Both6.2 models reject reasoning effort none. Knowledge cutoffs are not release dates: leave release date unknown unless an actual launch source is established.

Subscription allowances belong to the cited **ChatGPT Work/Codex** surface, not generic ChatGPT web-message limits or API credits. Plus estimates are workload-dependent; Pro's lack of a five-hour cap is not unlimited overall usage. API-key usage is billed separately. Model pages explain this distinction rather than promising unverified rollout or free API access.

Before the authorized flagship update, the controller inspected GSC Web search for October19–November15,2026 (28days), query containing `claude`: zero reported impressions/clicks and no visible query rows. No exposed query-to-page ranking was established; anonymization and reporting delay mean this is not proof of zero demand. `/compare/claude-vs-gpt` may therefore target Opus5.5/GPT-6.2 Astra while retaining the previous Opus4.5/GPT-5.2 facts and SWE-bench evidence in an explicitly historical section. Do not transplant76.8/72.8 into the current pair or claim a new common-harness result.

Execution and acceptance follow [PIVOT-08's frozen contract](../operations/contracts/PIVOT-08.md): one developer and independent reviewer, exact candidate/source/arithmetic/targeted SSR, one necessary pushed-commit build, at most13 directly affected production HTTP requests, no extra build/full suite or local service. Preserve unchanged evidence and true first-publication dates. Only genuinely changed sitemap entries receive November18 lastmod; old source checks retain their own dates. After production acceptance, this request specifically authorizes GSC sitemap submission and six new URLs' indexing requests; submission is not indexing. No additional scheduled task is created. Implementation, fixed-SHA acceptance, release/platform identifier and GSC outcomes will be appended here when actually verified.

Delivered: exact candidate `7667cb34a5477d877e77daa6a5a366d9b697ba39` passed independent acceptance, was pushed/fresh-verified and deployed as Cloudflare `91e98e0f-a025-44ec-92ec-e7d5a5032f4f`. One necessary production build/typecheck passed. Independent production acceptance passed50checks using exactly13HTTP requests, all200, at November18 17:26:58–17:27:02 Asia/Shanghai; this confirms content online, not an exact traffic-switch timestamp. Actual inventory is51/20/19, and the six pages are enabled. The initial metadata-only failure and original reviewer evidence are preserved. See [completion and remaining items](../operations/evidence/PIVOT-08/completion.md).

Existing `pairvu-gsc` was updated through the app automation action, not replaced or duplicated. Its Wednesday10:00 Asia/Shanghai schedule is unchanged; next run November25. Add the six new URLs as a November18 batch and the affected existing pages' post-release crawl dates; preserve the second-stage four-page priority, Haiku's already-indexed observation and all historical baselines. The sitemap submission was accepted by GSC, but subsequent sitemap detail showed **unable to read / one common HTTP error**, last read November16, discovered43. Ordinary production HTTP200/51URLs does not prove successful Googlebot access. Monitoring must report that discrepancy without blind resubmission, changing firewall/security rules or doing more development/testing. Per-URL request outcomes are in the completion record; requests do not establish indexing.

Next action: the existing November25 read-only GSC report will automatically check sitemap recovery, six-page discovery/crawling/indexing and affected-page recrawl dates, dependent on a usable authenticated session or user export. Login/CAPTCHA require handoff. Any separately proposed root-cause repair or additional publication needs a scoped authorization. Meeting20models alone does not pass the expansion gate: the new batch still needs actual indexing/impression evidence. No further development or backlink outreach starts automatically.

## Previous delivery — PIVOT-05 (completed 2026-11-16)

The previous A–D delivery is complete. The user has authorized exactly two further stages under [PIVOT-05](../operations/contracts/PIVOT-05.md), with independent fixed-commit acceptance and GitHub-first production verification after each stage. Stage 2 starts only after Stage 1 production acceptance.

1. **Stage 1, existing content only (43 URLs / 16 profiles / 15 pair comparisons):** verify four missing exact-model price/access states, Qwen3.5 context/region price tiers, and the Qwen3-8B LoRA deployment condition; repair Gemini 3.1 Pro Preview's exact source; apply the approved benchmarks hub metadata and explain the two existing benchmarks; repair quality evidence/limitations for Claude/GPT/Gemini exact-version pairs and align ChatGPT vs Gemini's title/H1 while preserving Preview and the existing URL. Correct affected hard-coded model counts and real substantial-update dates. No third benchmark merely to reach a count.
2. **Stage 2, exactly two new URLs (45 URLs / 17 profiles / 16 pair comparisons):** publish Claude Haiku 5.5 and its Opus 5.5 comparison together. Use verified release/context/model ID, conditional token pricing, same-configuration CursorBench evidence and source dates. Link the new pair bidirectionally and reuse relevant existing Anthropic profiles, including Sonnet. No invented speed figures or additional family comparison pages.

Approved hub Title: `LLM Benchmarks Explained: What Each Test Measures | Pairvu`; H1 `LLM benchmarks`; description: `Every LLM benchmark on Pairvu explained — what it measures, which exact model versions were tested, and when each result was published.` Unknown publication dates remain explicitly unknown and distinct from collection dates.

Approved ChatGPT/Gemini Title: `ChatGPT vs Gemini: GPT-5.2 vs Gemini 3.1 Pro Preview | Pairvu`; H1 `ChatGPT vs Gemini`. This compares specified model versions, not the consumer subscription products.

Approved Haiku model Title: `Claude Haiku 5.5: Pricing, Context and Release Facts | Pairvu`; H1 `Claude Haiku 5.5`; description: `Claude Haiku 5.5 price per million tokens, context window, release date and official sources — plus how it compares with Opus 5.5.` Comparison Title: `Claude Haiku 5.5 vs Opus 5.5: Pricing, Context and Benchmarks | Pairvu`; H1 `Claude Haiku 5.5 vs Opus 5.5`; description: `Compare Claude Haiku 5.5 and Opus 5.5 pricing, context windows and published benchmark results, with official sources and configuration notes.`

Missing current pricing does not establish a weights-only offering. Historical prices cannot masquerade as currently purchasable rates; later model prices cannot fill older version records. All new access dates reflect actual checks. Keep USD display with original currency and the existing dated static FX snapshot. Do not transplant Opus 5.5 or other Gemini results into Opus 4.5/GPT-5.2/Gemini 3.1 Pro Preview comparisons. Each new number needs a supporting source and exact configuration. No new benchmark, crawler, live-FX service, test framework, account/API/Stripe/customer change, or scaled page generation is authorized.

Existing observation tasks retain their schedules and read-only boundary. Add price conditions, exact-source drift, lifecycle status, and the two new URLs' own GSC release batch. Stage 1 edits do not reset first publication. The November 16 read-only GSC inspection subsequently checked all 45 URLs: 43 indexed, with the two Haiku URLs unknown to Google. See the dated GSC baseline below; indexing does not prove that today's edited content has been recrawled. With 17 profiles after Stage 2, scaling remains prohibited.

Stage 1 is implemented, independently accepted, deployed and production-verified on `a987739149a5794dc64bf839dc4744c4f311ca54` (Cloudflare `e21a5c25-9d16-4c99-9726-01504f3f9daf`). Inventory remains 43/16/15 with two benchmarks. Qwen3.5 has sourced Beijing conditional rates; DeepSeek-V3.2, Kimi K2.5 and MiniMax M2.1 current exact-model prices remain explicitly unconfirmed. The original local PARTIAL caused only by cleanup permission is retained alongside independent cleanup PASS. Stage 2 subsequently passed independent fixed-candidate and production acceptance on `c389517a570d1e4ed0fc4ace4b689b294bf0dd93` (Cloudflare `81c33d8e-2699-49d7-8926-93735b5f69a6`). The actual inventory is 45 sitemap URLs / 17 profiles / 16 comparisons / two benchmark detail pages, with zero orphan models. Its only new URLs are `/models/claude-haiku-5-5` and `/compare/claude-haiku-5-5-vs-claude-opus-5-5`, first published in production on 2026-11-16. No GSC indexing claim was made at production acceptance; the later read-only observation is recorded separately below. See [PIVOT-05 completion and evidence](../operations/evidence/PIVOT-05/completion.md).

## Completed four-stage delivery history

### Stage A — foundation

- Repair `/best/open-source-models` title, description, H1, and opening paragraph for the approved target “open source LLMs,” while retaining license caveats and non-ranking language.
- Add `/models`; route Header, homepage, Footer, and every model profile back to the directory.
- Give six priority comparisons unique search-oriented metadata, H1, and an exact-version subtitle without “Which Wins” framing: Claude vs GPT, DeepSeek vs ChatGPT, ChatGPT vs Claude vs Gemini, GPT vs Gemini, Claude vs Gemini, and Fable vs Opus.
- Verify DeepSeek-V3.2, Kimi K2.5, MiniMax M2.1, and Qwen3.5-397B-A17B price status from their model-owner sources. If an exact-model hosted price is not established, say precisely that it is unknown and link the official weights/source; never substitute a successor price.
- Present “Qwen 4 Max Preview” naturally while preserving model ID `qwen4-max-preview`, canonical `/models/qwen-4-max-preview`, Token Plan-only access, no pay-as-you-go price, and the 2026-11-25 24:00 UTC+8 preview boundary.
- Expected inventory: 35 sitemap URLs, 14 model profiles, 9 comparison pages including the fixed three-model page.

Stage A acceptance requires the existing model-pivot check, typecheck, necessary build, targeted HTTP 200/metadata/canonical checks, unchanged legacy status behavior, fixed candidate SHA, independent QA on that SHA, and production verification. **Stage B cannot start before all of those gates pass.**

### Stage B — complete the internal-link network

Only add these comparisons: Kimi K2.5 vs DeepSeek-V3.2; MiniMax M2.1 vs GLM-5; Qwen3.8-2.4T-A95B vs Qwen3.8-27B; Qwen3.5-397B-A17B vs Qwen3.8-27B. Each page must cover parameters, modality, license/weights, access/deployment state, source-compatible quality evidence, and a pair-specific human recommendation. Expected inventory: 39 URLs, 14 models, 13 comparisons, with every model receiving at least one reasonable comparison inbound link.

Stage B depends on Stage A production verification and must independently prove no orphan model, bidirectional links, unique metadata/canonical, and no cross-harness score synthesis.

Stage A passed independent production acceptance on release `3e207dfc18aea85f14bf79ff2127bab6b01774f9` (Cloudflare `7027e158-cb0e-415e-a17b-6d567bef5fed`). Stage B subsequently passed fixed-SHA independent QA and production verification on release `baea0b1b2e0cc656605bdfa783a7644d6399481e` (Cloudflare `b61e69ae-9e1e-483c-9601-dca6e61372a9`). Its accepted inventory was exactly 39 URLs, 14 models, and 13 comparisons, with no orphan model.

### Stage C — benchmark depth, no new URL

Deepen `/benchmarks`, CursorBench, and BrowseComp with method, version, update date, coverage matrix, configuration, cost, and limitations. Keep BrowseComp’s benchmark-owner baseline separate from vendor reports. Improve high-value decision copy only where sources support it. Do not create a composite score or expand the URL inventory.

Stage C depends on Stage B production verification and independently verifies visible method/version/configuration, source traceability, and absence of composite or cross-harness ranking.

Stage C passed fixed-SHA independent QA and production verification on release `7daa548307ac3c21b33dbf6cfa03424ee1fb6258` (Cloudflare `1679090a-dc7d-466f-9736-8c3202a82431`). It kept 39 sitemap URLs, 14 model profiles, 13 comparison pages, and two benchmark detail pages. It added the owner-stated method, version/date, a catalog coverage matrix, exact configurations, owner-reported cost or an explicit “not reported” state, model/profile links, and limitations. BrowseComp’s 2025 owner baseline remains separate from Z.ai’s 2026 vendor report.

### Stage D — two evidence-backed model pairs

After official source verification, add a Sonnet 5.5 profile plus Opus 5.5 comparison, and a Muse Wonder profile plus GPT-5.2 comparison. Exact model ID, price, context, date, and preview boundary are required. If exact-model evidence cannot support both pages in a pair, publish neither. Expected inventory: 43 URLs, 16 models, 15 comparisons.

Stage D depends on Stage C production verification. The remaining four model candidates require a later sourcing decision and are not authorized by PIVOT-04. Coding best pages, new benchmarks, and 100–300 bulk comparisons also remain later decisions.

Stage D passed fixed-SHA independent QA and production verification on release `4aa3211de6adeda413d31d165b45cf4485085338` (Cloudflare `5d60ac49-d2d4-4cfe-a870-98df3440e2b5`). It added only the two contracted pairs: Claude Sonnet 5.5 with Opus 5.5, and Muse Wonder with GPT-5.2. The final production inventory is 43 sitemap URLs, 16 model profiles, and 15 comparison pages, with no orphan model; all 43 URLs returned 200. Anthropic supplies Sonnet 5.5's exact launch date, ID, 1M context and USD pricing. Meta supplies Muse Wonder's 2026-10-12 launch, exact ID, 1,048,576-token context, preview status, Model API availability, and Standard-mode USD pricing. Muse Wonder is not conflated with Muse Wonder Full, and max reasoning effort is not presented as the Full variant.

## Evidence, acceptance, and release rules

For every stage: freeze the page list and owner sources; run only the existing focused inventory/type checks plus one necessary build and targeted HTTP; stop temporary services; create a fixed candidate commit; obtain independent QA on that exact SHA; then follow GitHub-first push, fetch/exact-SHA verification, same-SHA deployment, and targeted production verification. A local PASS is never a production PASS. Accounts, Stripe, APIs, customer data, GSC writes, migrations, bulk generation, and new test frameworks are outside this roadmap.

Legacy routing remains invariant: `/guides` with or without slash returns 410; `/examples` redirects once to `/`; `/checks` redirects once to `/leaderboard`; unknown paths return 404; health returns 200.

## Controlled expansion gate

Do not evaluate scaled comparison publishing until all conditions hold simultaneously: at least 20 sourced model profiles; every model has a reasonable comparison inbound link; each stable GSC release batch has at least 80% indexing; there is no concentrated canonical, soft-404, or crawled-not-indexed problem; and pages show real impressions. Without connected GSC data or a current manual export, the indexing gate is BLOCKED and the decision is **do not scale**.

## GSC batches and observation cadence

Track first launch, PIVOT-02, PIVOT-03, Stage A, Stage B, Stage D, and PIVOT-05's Haiku pair as separate batches. Edits to existing URLs must not reset their original first-published date.

- `pairvu-2`, Mondays 09:30 Asia/Shanghai: read-only official source, model availability, broken-link, orphan, sitemap, and status-code health report.
- `pairvu-gsc`, Wednesdays 10:00 Asia/Shanghai, next November 18: batch-level submitted/indexed/crawled/canonical/soft-404/impression report. Prioritize the Haiku pair's discovery, crawl and indexing, then compare today's edited pages' crawl dates against the November 16 baseline below. Without a GSC connection, request a manual export and do not infer results.
- `pairvu-3`, monthly on day 1 at 10:30: model count, per-model comparison coverage, staleness, batch indexing, and expansion-gate decision. Any unmet condition means **do not scale**.
- `qwen4-preview`, 2026-11-26 09:00: verify post-preview availability. Until the documented 2026-11-25 24:00 UTC+8 boundary, do not call it retired. After verification, preserve its URL and links, mark the historical preview accurately, and remove it from current recommendations where applicable.

These are existing read-only observation tasks. Do not create duplicates, add pages, or publish automatically from an observation run.

All four existing tasks were updated through the Automations action and confirmed ACTIVE on 2026-11-15. The next scheduled checks are content on November 16, GSC on November 18, preview availability on November 26, and monthly review on December 1, in Asia/Shanghai. Reports identify evidence, changes, blockers, and the smallest follow-up; scheduled observation does not authorize code changes or deployment.

## PIVOT-04 dependency record (historical)

PIVOT-04 stages A–D are implemented, deployed, publicly enabled, and independently production-accepted. See [completion and release evidence](../operations/evidence/PIVOT-04/completion.md). Historical `JRN-04-FIX` remains `RELEASE_READY`, so the formal control CLI cannot safely claim this runtime unit; the registry records actual candidates and evidence without altering or deleting the historical lock/state. This is an administrative state limitation, not a claim that the formal unit is CLOSED.

Next actions: the existing read-only checks run automatically on their schedules. GSC submission and indexing conclusions require a connected property or current user export; they remain BLOCKED without it. The remaining four models require a later evidence-and-demand selection, not automatic development to meet a count. With 16 models and no verified GSC indexing data, the decision remains **do not scale**. No additional development or deployment proceeds automatically from this completed delivery.

## Current dependencies and next action after PIVOT-05

Implementation, both independent candidate acceptances, GitHub-first deployment, public enablement, and both independent production acceptances are complete. No temporary server or test account/production asset remains. Existing monitoring was updated through Automations and read back ACTIVE; the preview reminder was preserved. Next checks in Asia/Shanghai: GSC November 18 10:00, content November 23 09:30, Qwen4 November 26 09:00, monthly review December 1 10:30. These read-only reports proceed automatically; none authorizes further code or deployment.

The three older exact-model current API quotes remain unconfirmed; source/access/lifecycle distinctions are published rather than invented rates. The November 16 per-URL GSC inspection now establishes 43 indexed URLs out of 45; all six pre-Haiku batches are fully indexed. Haiku discovery/indexing, recrawl of edited content, and current impressions remain observation items. Recover a property session or request the specified exports if unavailable. Scaling remains prohibited with 17 models; passing the historical-batch indexing threshold alone does not meet all expansion gates. The pre-existing Chinese-models best-page sentence was recorded as a separate copy follow-up and was subsequently resolved by PIVOT-06-COPY; it was not folded into PIVOT-05. Historical JRN-04-FIX formal control state remains unchanged.

## GSC observation baseline — 2026-11-16

Read-only Chrome GSC inspection, 14:18–14:25 Asia/Shanghai, resource `sc-domain:pairvu.com`, verified-owner access with no login required. All 45 unique URLs were checked individually using Google's indexed-version records, not live URL tests or HTTP status as a proxy. **43/45 indexed (95.6%); all 43 pre-Haiku URLs indexed (100%).** The [45-row baseline CSV](../operations/evidence/PIVOT-05/gsc-2026-11-16.csv) records batch, first publication, status, crawl date, crawl/index permission, sitemap and canonical evidence. Original browser records remain under `/private/tmp/pairvu-gsc-45-2026-11-16/`; the CSV is the repository baseline for subsequent comparisons.

| First production date | Batch | Indexed / URLs |
|---|---|---:|
| 2026-11-11 | First launch | 16/16 |
| 2026-11-12 | PIVOT-02 | 10/10 |
| 2026-11-12 | PIVOT-03 | 8/8 |
| 2026-11-15 | PIVOT-04 A | 1/1 |
| 2026-11-15 | PIVOT-04 B | 4/4 |
| 2026-11-15 | PIVOT-04 D | 4/4 |
| 2026-11-16 | PIVOT-05 Haiku | 0/2 |

The Haiku URLs are `/models/claude-haiku-5-5` and `/compare/claude-haiku-5-5-vs-claude-opus-5-5`. Both report “Google 无法识别此网址”, no referring sitemap or page, and no applicable crawl/canonical data. They are not reported as crawled-not-indexed; this observation alone does not establish a technical fault. The first batch includes reused homepage/privacy URLs. Content-only stages add no batch and do not reset publication dates.

The sitemap list reports success, submitted/read November 16, with 43 discovered pages. Discovery count is not indexed count, and its difference from 45 does not identify individual URLs by itself. The coverage report is dated November 13: all-known totals 86 indexed/36 excluded; sitemap-filtered totals 57/10 still include historical URLs and must not replace this 45-URL denominator. All 43 indexed URLs show successful crawl, allowed crawling/indexing, self-declared canonicals and Google's canonical as the inspected URL. The homepage's sitemap detail alone shows a temporary processing error, while its crawl succeeded November 16 and the sitemap list is successful; retain this as an observation, not a sitewide failure claim. Click/impression/query data was not inspected in this run and remains unverified.

November 18 priorities, retaining the existing Wednesday 10:00 schedule:

1. Inspect each Haiku URL separately for discovery/referring sitemap, last crawl, fetch and indexing permission, indexed status/reason, and both canonicals; compare against this baseline and report changes or continued absence of data.
2. Compare crawl dates for November 16's edited/shared-rendering pages against the CSV, prioritizing `/best/chinese-models`, `/llm-pricing`, `/benchmarks`, the two benchmark details, the three Claude/GPT/Gemini comparisons, and the affected Qwen3-8B, Qwen3.5, DeepSeek, Kimi, MiniMax and Gemini model profiles. Use existing GSC reports/exports for the remaining affected pages; identify any uninspected dates as PARTIAL rather than expanding into HTTP or content regression tests.
3. In particular, `/best/chinese-models` last crawled November 12 23:53:25; `/llm-pricing` November 13 10:25:24; `/benchmarks` November 13 17:10:17. Three priority pair comparisons also last crawled November 13. Report old/new crawl dates separately from indexed status. A later crawl is not proof that a particular revised sentence is in Google's indexed HTML; do not claim that without inspecting that evidence. Dates above retain the GSC display timezone.
4. Read sitemap status/read date/discovered count and coverage-report freshness; retain existing batch and performance reporting with explicit windows and denominators. Explain lag, unknowns, changes and the smallest follow-up. No automatic expansion decision from the 95.6% figure.

These observations authorize only documents and the existing task prompt to be updated. No new task, code, tests, production release, sitemap submission, indexing request or validation action is authorized. The next read-only report proceeds automatically November 18, dependent on an accessible GSC session or current export; login is handed to the user if required.

## Completed single-copy follow-up — PIVOT-06-COPY

The user authorized only the stale Qwen3.5 sentence in `/best/chinese-models` to be replaced with a link to the existing Pairvu model profile. No other runtime content, metadata, dates, data, URL inventory or product boundary is changed. Acceptance is limited to the fixed-commit single diff and target SSR, followed by exact-release health, the target page and the existing profile in production. No extra local build, full suite, local server, GSC or automation work is authorized. Implemented, independently accepted, pushed and production-verified on `c22500662b53823510e60f9debe25ac0ab9933b2` (Cloudflare `1c6ff4b8-8d96-4a89-a01d-90d425df76e6`). The target list item now links to `/models/qwen3-5-397b-a17b` and no longer says no profile is published. Candidate verification used only the exact diff and target SSR; production verification made three HTTP requests (health, the target page, and its existing profile), all 200. Eight candidates, original official sources and metadata/date are preserved. No service or test asset was created. See [the scoped contract](../operations/contracts/PIVOT-06-COPY.md), [independent production acceptance](../operations/evidence/PIVOT-06-COPY/production-original.json), and [release record](../operations/evidence/PIVOT-06-COPY/release-record.json). This follow-up is complete; existing read-only observation proceeds automatically, with no further development/deployment or user action required.

## Bounded content depth plan — PIVOT-07, authorized stage A only

The November 16 follow-up deepens existing content without expanding the 45-URL inventory, 17 models, 16 comparisons or two benchmark detail pages. It does not authorize a tool site, API aggregation, paywall, composite score, multilingual content or bulk publishing.

**Stage A, now authorized:** populate `/leaderboard` from existing CursorBench 4.0 (four configurations) and BrowseComp (six configurations) data, ahead of the existing specification matrix. Match Title/H1 to benchmark leaderboards. Preserve source, exact configuration and dates for every score. BrowseComp's 2025 owner baseline and 2026 Z.ai vendor configurations remain separate evidence groups, never a combined ranking. Ten score records do not imply ten distinct models or current-model coverage. Add the existing official pricing source and actual check date within the three unknown-price rows for DeepSeek-V3.2, Kimi K2.5 and MiniMax M2.1. Exact current quotes remain unknown, not free; preserve availability/lifecycle distinctions. Unknown pricing never means no official API or weights-only distribution. Shared table propagation is intentional; catalog numbers and source dates are unchanged.

**Stage B, later decision:** collect official evidence for SWE-bench Verified and GPQA Diamond first; include SWE-bench Pro only if exact versions and compatible evaluation settings are documented. Extend existing benchmark hub/quality sections without assuming new URLs. Prioritize the three Claude/GPT/Gemini comparisons; update remaining comparisons only where genuinely affected. Shared benchmark names alone do not establish a common harness. Never force two paired scores per page or infer superiority from different tools/budgets. Check any alleged page publication-date bug against actual metadata before changing it; a model release date is not a page publication date. None of this stage is authorized automatically by Stage A.

Stage A acceptance is frozen in [PIVOT-07-A](../operations/contracts/PIVOT-07-A.md): exact two runtime files, independent target SSR, one necessary pushed-commit production build, and four targeted production requests (health, leaderboard, pricing, sitemap). Reuse unaffected route/data evidence. No new framework, local service, full regression, GSC write or automation change. Preserve the November 18 read-only GSC review, including the two Haiku URLs and recrawl dates for edited pages. The November 26 preview review remains scheduled and requires official availability verification before any later retirement edit.

The current GSC baseline remains 43/45 indexed on November 16; it is not a live recheck and does not permit scaling with only 17 models. Next: complete Stage A with independent acceptance and GitHub-first release; then only existing scheduled read-only observations proceed automatically. Stage B depends on a separate authorization and adequate official evidence.

Stage A is now implemented, independently candidate-accepted, pushed, deployed and independently production-accepted on `4637c6de246d15377a0abc51ae1a621ed673de30`, Cloudflare `2be9146f-7cce-4d17-a533-cab7e856bf78`. The four targeted production requests all returned 200; actual metadata, ten configuration scores, evidence grouping, 17-model matrix, three unknown-price source/date suffixes and the unchanged 45-URL sitemap passed. Current inventory remains 17 models and 16 comparison pages (15 catalog pairs plus one fixed three-way page). No local service or test asset was created. See [completion and remaining items](../operations/evidence/PIVOT-07-A/completion.md) and [original independent production acceptance](../operations/evidence/PIVOT-07-A/production-original.json). Evidence/document archival is a separate commit and does not change or redeploy the accepted runtime. Stage B is not started; only the existing read-only observations continue automatically.

## Authorized Stage B — verified common evaluation settings only

The user separately authorized Stage B on November 16. Official source verification supports one narrow addition: SWE-bench Verified's 500-task bash-only leaderboard lists Opus 4.5 and GPT-5.2 with mini-SWE-agent 2.0.0, high effort and one attempt, both entries dated February 17, 2026, at 76.8% and 72.8%. Preserve the reported model tags and entry identifiers; an entry date and November 16 collection date are different from a publication or model release date. These are source-listed results, not Pairvu runs or claims of per-record maintainer verification; original checked/logs fields are null. Matching named effort does not imply identical inference compute. The owner's earlier generic $3/250-step methodology is not proof of per-record 2026 budgets.

Add only this paired evidence to the existing Claude vs GPT page and a SWE-bench Verified section/table at `/benchmarks#swe-bench-verified`, bringing explained benchmarks from two to three without a new detail URL. For the three core comparison pages, reduce repeated generic disclaimers to one methods note while preserving specific vendor settings and original facts, price, selection text and metadata. Correct core benchmark-coverage links against the new hub coverage. Gemini 3.1 has no matched record in the checked Verified snapshot: do not substitute Gemini 3/4 or say Google has published no scores. GPQA Diamond vendor numbers and SWE-bench Pro records with mixed agent/budget settings are excluded from numeric comparison; do not force two rows or five benchmarks. Other comparisons, model data, prices, leaderboards and schedules remain unchanged. See [frozen Stage B contract](../operations/contracts/PIVOT-07-B.md).

Acceptance stays bounded: the three authorized runtime files, independent source/diff/target SSR with an unchanged Haiku counterexample, one necessary exact pushed-commit build, then six production HTTP checks. Still 45 URLs, 17 models, 16 comparisons, two benchmark detail pages. No new framework, service, full regression, GSC write or automation change. Only existing read-only observation proceeds automatically after this release; the scaling gates and product boundaries remain unchanged.

Stage B is now implemented, independently candidate-accepted, pushed, deployed, publicly enabled and independently production-accepted on `4e26c5b2b99faecb65ce6f7d9a812063ecdd6e84`, Cloudflare `f25195e4-22f6-4512-b4e4-1be2e2142c5a`. Official raw-source hash and both original records were independently checked offline. The four affected pages matched accepted candidate SSR in production, including actual metadata and one methods footer per core page; all six production HTTP requests returned 200. The sitemap remains exactly the same 45-URL set. No additional page, model, service, test account or production asset was created. Source selection/exclusions and original review diagnostics are preserved in [Stage B completion and evidence](../operations/evidence/PIVOT-07-B/completion.md). Final evidence/document archival is pushed separately and does not redeploy runtime. Next: existing November 18 read-only GSC/content observations continue, dependent on the saved sessions or current exports; no automatic new data intake, expansion or further development.

## November 18 GSC task update after Stage B

On November 16, the existing `pairvu-gsc` heartbeat was updated through the Automations action and read back ACTIVE, with its identity, name, thread and Wednesday 10:00 schedule unchanged. The next review remains **2026-11-18 10:00 Asia/Shanghai**. No automation was added. Original batch/performance reporting and other edited-page checks remain; Haiku's two URLs stay first for discovery, last crawl, fetch/index permissions and result, indexing reason, referring sitemap and both canonicals.

Immediately after the Haiku table, report these four existing Stage B URLs separately:

| URL | Last-crawl baseline from November 16 CSV (original GSC display time) |
|---|---|
| `/benchmarks` | 2026-11-13 17:10:17 |
| `/compare/claude-vs-gpt` | 2026-11-13 16:04:20 |
| `/compare/gpt-vs-gemini` | 2026-11-13 15:50:45 |
| `/compare/claude-vs-gemini` | 2026-11-13 10:28:28 |

For each, show baseline crawl, current indexed-version last crawl, whether it advanced, whether it can be confirmed after Stage B went live, current indexing/fetch result and both canonicals. The release is `4e26c5b2b99faecb65ce6f7d9a812063ecdd6e84`. Its [independent production acceptance](../operations/evidence/PIVOT-07-B/production-original.json) confirmed new content online at **2026-11-16T08:15:50.115387Z (16:15:50 Asia/Shanghai)**. This is an online-confirmation time, not a fabricated exact deployment-switch timestamp. The recorded pre-release check began at 08:11:50Z; treat crawls within that release-to-confirmation window as indeterminate unless better evidence exists. Verify the GSC display/API timezone before comparison; retain raw timestamps and state when timezone is unknown.

A crawl later than the online-confirmation time establishes a post-release crawl; advancing beyond the old baseline alone does not. Report pre-release, indeterminate or missing records explicitly. Even a post-release crawl does not prove the SWE table or revised text is in Google's indexed HTML without that specific evidence. Do not substitute a live test or HTTP200, reset first publication dates, or create a new indexing batch for these edits. The original [45-row GSC baseline](../operations/evidence/PIVOT-05/gsc-2026-11-16.csv) and historical acceptance evidence remain unchanged.

This update changes only the existing task prompt and documents, without running GSC now, developing, testing or releasing. The scheduled read-only report proceeds automatically, dependent on an accessible GSC session or current manual export; hand login to the user when required. No new task, indexing request, sitemap submission, validation or automatic site change is authorized.

## GSC observation update — 2026-11-18

The read-only browser session accessed `sc-domain:pairvu.com` without another login. All nine crawled-not-indexed examples and all eight noindex examples were read and matched against the existing 45-URL inventory. Nine current URLs were individually inspected: the two Haiku URLs, the four Stage B URLs, and the three current URLs appearing in the historical exclusion list. These are indexed-version records, not live tests. This was not another complete 45-URL survey; no new whole-site indexed count or rate is established. The November 16 CSV and original development/acceptance evidence remain unchanged. The browser observations are recorded in this conversation and the tables below; no new raw DOM archive was created.

The all-known-pages coverage report still displayed **last updated November 13**, 86 indexed and 36 excluded. Its examples and individual URL-inspection records disagree for three current pages. Retain both observations rather than interpreting nine exclusions as 9/45 current content failures. A zero discovered-not-indexed count does not establish that all 45 current URLs were discovered or crawled.

### Haiku first-indexing follow-up completed

| URL | November 16 status | November 18 indexed-version status | Last crawl, original GSC display | Referring page |
|---|---|---|---|---|
| `/models/claude-haiku-5-5` | Unknown to Google | Indexed | 2026-11-17 04:07:50 | `/leaderboard` |
| `/compare/claude-haiku-5-5-vs-claude-opus-5-5` | Unknown to Google | Indexed | 2026-11-17 07:25:22 | `/models/claude-haiku-5-5` |

Both show successful smartphone Googlebot fetches, crawling/indexing allowed, self-declared canonicals and Google selecting the inspected URL. Neither detects a referring sitemap; this alone is not a failure given successful discovery, crawl and indexing. First-indexing follow-up is complete. Subsequent scheduled reports retain ongoing indexing/canonical observation and use these results rather than repeating the November 16 unknown state as current.

### Stage B post-release crawl remains unconfirmed

| URL | November 16 baseline last crawl | November 18 last crawl | Advanced / confirmed post-release crawl |
|---|---|---|---|
| `/benchmarks` | 2026-11-13 17:10:17 | 2026-11-13 17:10:17 | No / no evidence |
| `/compare/claude-vs-gpt` | 2026-11-13 16:04:20 | 2026-11-13 16:04:20 | No / no evidence |
| `/compare/gpt-vs-gemini` | 2026-11-13 15:50:45 | 2026-11-13 15:50:45 | No / no evidence |
| `/compare/claude-vs-gemini` | 2026-11-13 10:28:28 | 2026-11-13 10:28:28 | No / no evidence |

All four are indexed, fetched successfully, allow crawling/indexing and have matching self canonicals. Their unchanged November 13 crawl records provide no evidence of recrawling the November 16 release. The next scheduled review prioritizes these four pages and compares against both this observation and the existing Stage B online-confirmation reference above. The GSC display did not specify a timezone; retain raw times and do not silently convert them. No indexed/crawled HTML was inspected, so indexing the revised SWE table or text is unverified even if a later crawl is subsequently observed.

### All nine crawled-not-indexed examples

Paths below use `https://pairvu.com` unless a full URL is shown. The example-list dates are retained separately from current individual inspection results.

| URL | Example-list last crawl | In current 45? | November 18 individual inspection |
|---|---|---|---|
| `/models/qwen-4-max-preview` | 2026-11-14 | Yes | Indexed; last crawl 2026-11-14 19:50:16 |
| `/compare/deepseek-vs-chatgpt` | 2026-11-13 | Yes | Indexed; last crawl 2026-11-13 18:00:14 |
| `/llm-pricing` | 2026-11-13 | Yes | Indexed; last crawl 2026-11-13 10:25:24 |
| `/benchmarks/controlled-visual-qa/pairvu-controlled-visual-qa-v1.csv` | 2026-08-30 | No | Not individually inspected; legacy data asset |
| `http://pairvu.com/manifest.webmanifest` | 2026-08-30 | No | Not individually inspected; manifest asset |
| `/opengraph-image?b916238a57b3764b` | 2026-08-29 | No | Not individually inspected; image asset |
| `/opengraph-image?66de95bae66c5519` | 2026-08-28 | No | Not individually inspected; image asset |
| `/benchmarks/controlled-visual-qa/pairvu-controlled-visual-qa-v1.json` | 2026-08-26 | No | Not individually inspected; legacy data asset |
| `/opengraph-image` | 2026-08-13 | No | Not individually inspected; image asset |

The three current pages allow crawling/indexing, fetched successfully and have matching self canonicals. The historical exclusion list alone does not justify content rewrites or asset cleanup.

### All eight noindex examples

| Path | Example-list last crawl | In current 45? |
|---|---|---|
| `/account/releases` | 2026-10-19 | No |
| `/sign-in?next=/account/releases` | 2026-10-19 | No |
| `/account/products` | 2026-10-18 | No |
| `/sign-in?next=/account/products` | 2026-10-18 | No |
| `/account` | 2026-09-06 | No |
| `/sign-in` | 2026-09-06 | No |
| `/account/batches/new` | 2026-08-26 | No |
| `/sign-in?next=/account/batches/new` | 2026-08-26 | No |

These are legacy account/login addresses, with zero intersection with the current 45-page inventory. No current model/comparison page appears in this noindex list. Do not remove these exclusions merely to clear report counts; no individual inspection or runtime change to these eight URLs was performed.

### Existing automation and next action

The original `pairvu-gsc` heartbeat was updated through Automations on November 18 and read back ACTIVE. Its ID, name, thread and Wednesday **10:00 Asia/Shanghai** schedule are preserved; the next regular run is **November 25, 2026**. No new automation is created. The prompt records Haiku's completed first indexing, makes the four Stage B post-release crawl records the first reporting priority, and retains Haiku ongoing status, other edited-page checks, original batch reporting and performance windows. It records the historical exclusions without turning them into a new repair task.

Only documentation and the existing automation prompt change in this follow-up; commit and push these records without a production release. No development, tests, live tests, indexing requests, sitemap submission, validation, new connection or feature enablement is included. Current sitemap status and search performance were not checked in the November 18 observation. The next read-only report proceeds automatically, dependent on an accessible GSC session or current export; login requires user handoff. Scope remains 45 URLs / 17 models / 16 comparisons, with no expansion authorized.
