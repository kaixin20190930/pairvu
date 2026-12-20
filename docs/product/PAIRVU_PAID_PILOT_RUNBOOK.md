# Pairvu 按次迁移验证试点执行手册

2026-12-20 · PV-07 · v1.1 · [主 PRD](PAIRVU_PRD_2026-12-18.md) · [现行 Roadmap](../PAIRVU_MODEL_CONTENT_ROADMAP.md)

## 1 客户和报价

服务对象是有正在运行的文本 AI 工作流、能明确替换或优化目标、有对应决策人和可准备业务样本的小型团队。优先结构化提取、文本分类、文书反馈、带工具的文本流程。优先在近期模型下线、实际质量回归、API 费用或等待时长变化时与负责人沟通。免费入口用于先判断是否值得付费。

| 项目 | 首轮固定试验规格 |
|---|---|
| 单次服务报价 | USD 199，报价实验假设，付款前确认币种、范围、时限和应付总额 |
| 工作量 | 一个已有文本流程，现用方案与一个候选模型或配置，最多 100 条已准备的原始任务，一轮失败分析和一次针对性修正复测 |
| 客户提供 | 任务及原验收规则、可脱敏的已备样本/结果、真实版本与调用条件、成本及延迟证据；模型调用使用客户获准的环境与预算 |
| 交付物 | 一份可复核的迁移决策报告、关键反例分类和匿名案例编号、成本及延迟口径、一项最小修正或复测方案、部署前条件与回退清单 |
| 交付时限 | 目标为完整资料、范围及付款确认后 2 个工作日完成首份报告，在报价时确认实际时限。客户复测结果就绪后安排一次针对性复核 |
| 额外费用 | 客户承担自己环境的供应商调用费用。新建标注集、定制适配器、多流程、多候选、超额样本或重复交付单独报价 |
| 不包含 | 自动切流、接管 API 密钥、托管执行、实时生产调用、代为修改代码及最终上线担保 |

报告可以建议继续使用当前方案、修正配置或暂停迁移。只要按范围交付可复核的证据和下一步，暂缓也是有效交付。首批服务不承诺节约比例、通过率或生产上线结果。

## 2 执行方式

| 步骤 | 执行人及验收 |
|---|---|
| 发现候选 | 阅读可追溯的近期公共业务或技术信号，确认团队及联系渠道有合理关联。一对一询问实际工作流、决策时间和是否还面临变更。使用既有 Pairvu 联系渠道，避免重复联系同一团队 |
| 免费资格诊断 | 记录是否在生产、有明确变更或成本目标、决策负责人及能否准备结果四项。未确认任何一项保留待核。先展示免费报告和 Switch Check 如下 |
| 确认范围 | 按下节表单冻结场景、测试条件、数量、费用双方、判据、容错及交付时点。客户确认后记录正式报价的版本、日期与接受情况 |
| 收款 | 客户确认范围后，准备单次 Stripe 发票或付款链接；发出前由站长确认正确的收款账户、付款人、金额和订单。核对 Stripe 实际付款状态及交易编号，记录税费、服务费和退款。不开订阅、不发积分、不模拟收款。退款按照已确认的订单条款处理；出现无法履行的情况先与客户确认补救或退款，再由站长确认执行 |
| 对齐与复核 | 客户在自有获准环境导出基线及候选 JSON，使用本地 Switch Check，双方确认相同样本与冻结判据。比较未知项、原始失败和新增退化，必要时补看客户许可的脱敏证据 |
| 交付 | 使用第 4 节标准生成报告及其脱敏导出文件。由客户核对其输入、结论和实际决策。一次修正后，复测保持原结果、单列新增尝试、不同配置、额外费用和分母 |
| 追踪采纳 | 询问此次报告是否改变了实际上线安排或配置、何时执行、哪些风险被避免、哪些问题仍需复测、是否愿意再次付费。保留用户自己的答复和证据，未回执保持未知 |

免费资料链接：[工作量估算](https://pairvu.com/compare#workload-cost)、[公开脱敏报告](https://pairvu.com/compare#migration-report)、[本地 Switch Check](https://pairvu.com/compare#switch-check)、[隐私说明](https://pairvu.com/privacy)。

## 3 资格与订单确认清单

这份记录由交付负责人在报价前核对，客户可以先用简短的非敏感概括回答。

- 业务流程、当前配置/模型与提供方渠道，预期改动、原因与期限。
- 决策人和负责执行的人，确认是否已有生产业务及是否存在真实替换/优化需求。
- 候选型号、版本、渠道、必要的参数差异，原模型是否仍可运行或只有真实历史结果。
- 已备数据样本总数、分组、指纹、评价标签版本、关键错误、最低合格率、延迟预算、费用预算与是否含人工复核。
- 客户能在自己的合法获准环境执行；不要求将密钥、未脱敏的个人信息、商业秘密或原始客户内容发送给 Pairvu。约定仅分享汇总/授权匿名证据。
- 核对预设部署停止条件、负责人、已验证的回退配置或备用方案。
- 客户书面接受报价、范围、交付时间、复测及补救约定；记录供应商调用费另计和实际退款条件。

### 英文报价文字（确认范围后）

> **Pairvu Migration Validation Pilot — $199 one time**
>
> Scope: one existing text-AI workflow, one candidate or configuration, up to 100 prepared cases, one failure analysis, and one focused retest after a proposed correction. You run the model in your own authorized environment and cover provider usage. We review redacted results and deliver a decision report covering new failures, cost per qualifying task, observed latency, remaining evidence gaps, and recovery conditions. We do not need your API keys or production access. We agree on the case set, timing, fee and delivery date before payment. The report may recommend keeping or postponing a change.

## 4 报告交付标准

| 必须出现 | 可判定验收 |
|---|---|
| 第一页 | 一个明确的保留、暂缓、证据不足或有条件的有限复测/灰度建议。列适用范围、阻断风险和会改变结论的证据 |
| 身份及版本 | 原/候选请求名、实际响应、渠道、配置指纹、时间、允许变量；未知值显式 |
| 原始判据及对齐 | 样本、任务和验收标签版本固定。报告计划、已尝试、运行失败、未执行、有效配对、单侧及无法确认的记录 |
| 质量 | 请求成功、可解析、应用有效、业务合格分母分开；四格与新增失败、关键反例、证据支持和未核项；原判据和事后诊断分别统计 |
| 成本 | 估算或账单、原币及日期、覆盖费用；全部尝试计费含重试、回退及人工已知费用。每千请求、每千原任务及每千合格分别列示，零合格时无法计算；未核净收益留空 |
| 时延 | 计时边界、样本量，成功尝试与全部尝试 P50/P95、重试超时及未测等待；同条件才比较 |
| 复测 | 一项最小措施、冻结后的新验收规则、未参与调参的验证集与可接受门槛 |
| 停止和回退 | 关键错误、阈值恶化或预算越界暂停；核实旧配置和备用的可用性、恢复责任人、去重与对账。有鉴权错误停止批次，未验证备用时暂停受影响步骤 |
| 限制和隐私 | 客户提供的评估和证据的独立性、调用/生产范围、缺失资料、汇总匿名编号及不含原文/凭证；客户有最终部署责任 |

每单保存冻结报价、脱敏报告、用户确认或拒绝、人工分钟及实际费用证据。无需新建在线客户数据系统；客户原文件保留在其浏览器或获准环境内，匿名导出经客户主动批准分享。

## 5 商业试验及记录

使用不含客户姓名/凭证的汇总记录同步产品 Roadmap。客户、联系地址、邮件原件、订单及私有报告仅保存在获准的私有台账中，公共仓库只记录汇总和流程。

记录字段：团队去重键、业务公开证据及核对日期、渠道、资格四项、联系/回复/报价/范围接受/付款/报告交付/采纳/复购的时间与状态、真实付款金额/实际费用/退款、人工分钟、来源及未回执原因。初始联系数量与合格团队报价数量分别统计。

| 指标 | 门槛 |
|---|---|
| 实际合格团队看到报价 | 至少 10 家独立外部团队（已联系但未确认实际需求、决策人和样本的线索不计） |
| 实际付款 | 至少 2 家独立外部实付，核实支付记录及退款情况 |
| 实际调整决策 | 至少 1 家据报告实际改变上线安排或部署配置，需客户确认，单纯表示认可不计 |
| 复用性 | 记录每单人工分钟和可复用规则。目标约 90 分钟首份分析、约 2 小时复做第二份报告 |
| 复购 | 至少 2 家真实复购或预付下一周期后再评估持续监测/订阅投入 |

参考贡献估算（非实际账单）：199 美元 - 90 美元人工机会成本（1.5 小时 × 60 美元）- 9 美元非模型杂项 = 100 美元。约 190 分钟为该假设下的人工盈亏临界点。每单实际付款手续费、退款、工具开支及人工时长单列复算。若目标客户预算很低且预计绝对收益不足，先提供免费诊断；若交付耗时超过可接受预算，缩小范围或单独报价。

### 首轮执行窗口

以本轮首封有效邀约日期为起点，先用两周验证获取样本、真实回复及报价意愿。首周筛选和一对一联系具备明确公共信号的团队，优先有上线责任的人；第 7 天复盘回复与资格缺口，第 14 天按实际报价、付款、交付、采纳和成本确认是否继续同一范围。仍以原 PRD 的第 22–45 天商业验证门槛做投入决策，节假日未回复列为待定而非否定。低于门槛时依据原规则继续免费诊断、缩小试点或暂停扩大投入。

首批启动于 2026-12-20，手工回顾日期为 2026-12-27 和 2027-01-03。优先为客户确认的单笔固定范围准备 [Stripe 发票草稿](https://docs.stripe.com/invoicing/dashboard)，需要付款链接时参考 [Stripe 单次付款链接](https://docs.stripe.com/payment-links)。客户范围确认及站长审核发出前，保留草稿状态或未分享链接，使用前确认付款方式为单次。第一周未得到范围确认时，保留线索及回复状态，继续判断资格，不记录虚构成交或创建收款对象。

普通来源健康检查、GSC 和原观察窗口按此前节点执行。试点进展单独在私有台账回顾，禁止将内部样例、免费报告、兴趣回复、测试付款和自身账号操作计为外部实付。

## 6 P0 Delivery Templates

以下四份英文模板供客户自行复制填写，或由交付负责人在约定范围内协助整理。空白代表待填，未知使用 `unknown`（原生 JSON 使用对应 `null` 或枚举 `unknown`）。可选诊断只在客户有真实判据时填写。所有原始样本、提示词、输出、身份映射及细粒度业务资料留在客户获准环境，向 Pairvu 分享仅限另行确认的脱敏汇总与案例证据。模板就绪代表人工流程可用，实际客户交付尚未发生。

### 6.1 Scope and evaluation manifest

| Field | Customer entry |
|---|---|
| Workflow, intended change, reason and decision deadline | [Fill in] |
| Decision owner, evaluation owner, authorized execution environment | [Fill in] |
| Baseline kind, requested ID, returned ID, snapshot, channel and effective route | [Fill in; model/manual/rules or historical result] |
| Candidate kind, requested ID, returned ID, snapshot, channel and effective route | [Fill in] |
| Baseline / candidate frozen configuration version and fingerprint | [Fill in separately] |
| Dataset version, selection criteria, case count, source permissions | [Fill in; up to 100 prepared cases for this pilot] |
| Task, prompt, output schema, preprocessing and rubric versions | [Fill in; include tool/graph configuration if applicable] |
| Run date, tool permissions, sampling parameters, token/output limits, timeouts, retry rules | [Fill in separately for each run] |
| Intended difference and other conditions kept equal; material deviations | [Fill in; distinguish changes from unknowns] |
| Required task acceptance, critical errors, independent review and held-out rules | [Fill in before inspecting results] |
| Segment requirements (task, language, size, difficulty, category) | [Fill in; include minimum sample counts and essential groups] |
| Quality floor, critical failure rule, P95 limit, total budget, maximum cost per accepted task | [Fill in before evaluation; specify unit, currency and timing boundary] |
| Cost basis, included expenses, shared cost allocation and timing boundary | [Estimate/invoice/user-reported; API/full/unknown; request/end-to-end/unknown] |
| Stop conditions, fallback configuration, recovery owner and reconciliation procedure | [Fill in; record what has actually been checked] |
| Scope confirmation, data-sharing permission, agreed fee/timing and review date | [Customer and delivery owner confirmation; payment is separate] |

若历史模型不可复跑，可使用实际历史结果，明确配置或判据是否与候选可比较及具体未知项。预设门槛及样本分组在看结果前冻结。事后诊断另列，改变提示、参数或判据时保留原版本。未经核实的运行身份不可标为已验证。材料、权限或时间不齐时先交付资格诊断，避免收款后失去交付条件。

### 6.2 Paired case and attempt worksheet (CSV-ready)

客户可将现有表格整理为下列四种逻辑记录。表头可直接复制；行数不限于虚构示例。列名仅服务手工交付，现阶段网站直接读取的是[原生 JSON v1 或旧文书反馈 JSON](../../operations/contracts/PV-4.md)，CSV 由交付负责人在获准环境协助整理映射，不需要上传原文，也没有自动 CSV 导入功能。

**Case manifest**（同一 `case_id` 对应同一个原任务，双方复用）。

```csv
case_id,input_hash,alignment_hash,split,scenario,task_type,language,size_band,difficulty,category,input_ref,expected_format_ref,critical_check_ref
```

`input_hash` 与 `alignment_hash` 是客户用固定规范生成或核对的相同输入及对齐指纹，不能仅按行号推定；`split` 使用 `holdout` / `development` / `historical` / `unknown`。`scenario` 填写预先冻结的一项分组，客户需要复合分组时使用双方一致的分组标识。`task_type` 等独立维度及本地引用只在人工工作表中使用，保持原维度和组分母；现行 JSON 只接收一个 `scenario`。`input_ref` 等仅指向客户本地证据，可留空，分享时移除私有原始链接。

**Case result**（每个 run 的原任务一行，未执行也保留原任务行；成本及耗时以 attempt 表及分项记录为准）。

```csv
run_id,case_id,qualified,critical,reason,evidence,diagnostics,review_state
```

`qualified` 和 `critical` 使用 `pass` / `fail` / `unknown`（`critical=fail` 代表关键检查未通过）。运行/交付失败时 content judgment 保持 `unknown`，在端到端交付结果中单独统计。多维质量和人工评审状态记录在复核表中；`evidence` 和 `diagnostics` 可写已授权的简要诊断（例如同一图指标的数值、定义和版本），它们在 v1 中仅用于展示；不得把它们自动转成合格判定。

**Attempt and cost log**（每个实际尝试一行，重试保留顺序；同一批每次调用及其它已测费用只计一次）。

```csv
run_id,case_id,attempt_id,attempt_order,status,parsed,delivered,cost,currency,cost_scope,cost_basis,timing_boundary,seconds,input,uncached_input,cache_read,cache_write,cache_write_30m,cache_write_12h,output,reasoning,model_fee,tool_fee,preprocessing_fee,review_fee,fallback_fee,other_fee,cost_evidence_ref,cost_allocation_note
```

`status` 为 `ok` / `incomplete` / `auth` / `network` / `quota` / `access` / `timeout` / `protocol` / `failed`。`parsed` 与 `delivered` 需分别填写，终态必须成功、可解析、已交付才允许内容合格。`attempt_order` 是每个任务内的正序；没有尝试的任务映射为空数组。`cost` 采用声明币种及口径下已核实的单次费用；API 口径只含适用 API 费用，完整口径包含实际预处理、工具、重试、审核、回退等。列内金额按约定分配到尝试时，依据原记录及计算说明保证总额守恒，不重复计模型费或推理 token。整批共用费用无法合理分配或任何适用费用未知时，单列已知费用及缺口，完整成本标未知。无法确认的零费用不填 0。客户可在必要时单列完整任务时间如下，以免将尝试时间误当用户等待。

**Task elapsed time**（客户实际测量的单个任务耗时，含适用的尝试间隔、排队、预处理和人工复核）。

```csv
run_id,case_id,timing_start,timing_end,total_elapsed_seconds,elapsed_scope,review_seconds,measurement_evidence_ref
```

手工检查映射到原生 v1 时，按 run 生成 `schemaVersion: 1`、`runId`、`kind`、`taskVersion`、`rubricVersion`、`identity`（`requestedId`、`returnedId`、`snapshot`、`channel`、`route`、`configHash`、`verified`）及 `timing`、`currency`、`costScope`、`costBasis`；按原任务将 manifest 与对应 run 的 result 合并生成 `cases`，以 `attempt_order` 排好 `attempts`，映射其 `id`、`status`、`parsed`、`delivered`、`cost`、`seconds` 和可选 `usage`。同一 run 头的口径保持一致。结构化分项费用、整体任务时间及多维标签暂由人工汇总，不映射为未支持字段。转换前后核对双方任务数、重复 ID、原未执行数、尝试数、已知费用、配对和判据版本，转换后的文件仍保留在客户获准环境。完整手册已有 5 MB / 500 任务 / 每任务 20 次尝试 / 每文件 5,000 次尝试上限，按次收费仍限 100 条已备样本。

### 6.3 Blinded review and disagreements

先冻结评审规则（举例包括事实错误、遗漏、虚构、格式错误、引用不支持、可能更有用的新结果），按预先约定的样本抽取策略在客户环境为同一任务的两份结果生成随机 A/B 标识，避免从输出角色或文件名暴露模型身份。模型映射由评审组织者单独持有，独立评分锁定后才揭盲。保留评审不足或无法判定的案例；无实际盲审能力时注明由谁如何评价。

```csv
case_id,blind_side,rubric_version,metric_id,metric_value,unit,metric_verdict,error_category,critical,reason,evidence_ref,reviewer_code,reviewed_at,review_round,adjudication
```

| Review or decision field | Customer entry |
|---|---|
| Frozen metric definition, unit, threshold and required evidence | [Fill in per metric; pass/fail/unknown] |
| Independent reviewers and blind mapping held outside the worksheet | [Fill in; disclose deviations] |
| Critical error definition, disagreement and adjudication rule | [Fill in] |
| Agreed verdicts and unresolved cases | [Fill in; keep original and amended labels separately] |
| Label-revision reason, evidence, date and affected IDs | [Fill in when applicable] |

图结构任务的 influential terms、clusters、connections、missing links 或 graph differences 由客户自己的同版本图分析/评价流程产生；若任务确需这些指标，在本表记录定义、单位、阈值及匿名证据，按原任务审核。不假设图结构相似度等于业务可用性，图算法、可视化和自动评价尚未进入产品。

### 6.4 Migration decision report (customer copy)

依据 [Switch Check](https://pairvu.com/compare#switch-check) 已核实的计算以及人工工作表整理本节。仅填实际结果；以下为空白报告结构，可作为 Markdown、文档表格或客户现有报告使用。

**Migration decision** — [Retain current / Defer and retest / Insufficient evidence / Conditional limited shadow test]

**Scope and evidence**

- Workflow / baseline / candidate / channel / versions / configuration difference: [Fill in]
- Dataset, task and rubric versions, known evidence and limitations: [Fill in]
- Exact aligned / provisional / missing / unexecuted cases: [Fill in, distinguish approved cohort]
- Blocking failures and critical regressions: [Anonymous case IDs and concise evidence]

| Metric | Baseline | Candidate | Difference / coverage |
|---|---|---|---|
| Planned / attempted tasks / total attempts / retries | — | — | — |
| Request OK / parsed / application-valid / assessed / accepted | — | — | — |
| Known critical failures / unknown checks | — | — | — |
| Content acceptance among assessed / end-to-end acceptance among attempted | — | — | — |
| All-attempt P50 / P95 and measured attempt count | — | — | — |
| Successful-attempt P50 / P95 and measured count | — | — | — |
| Complete task elapsed P50 / P95 (manual where measured) | — | — | — |
| Known total cost and scope/basis/currency | — | — | — |
| Cost per 1,000 attempts / original attempted tasks / accepted tasks | — | — | — |

**Paired and segmented outcomes**（只在同判据、有内容裁决的已配对任务内生成四格，运行错误、未知和未对齐另列）。

| Segment (include overall) | Exact matches / judged pairs | Both accepted | Improved | Newly failed | Both failed | Unaligned / operational / unresolved | Critical findings |
|---|---|---|---|---|---|---|---|
| [Fill in] | — | — | — | — | — | — | — |

**Decision gates**

| Pre-agreed condition | Observed result / coverage | Pass / fail / unknown |
|---|---|---|
| Minimum end-to-end quality and essential segment requirements | — | — |
| New critical errors and material regressions | — | — |
| P95 with agreed timing boundary | — | — |
| Candidate total budget and cost per accepted task | — | — |
| Identity, matching conditions, independent evidence and verified recovery | — | — |

**Economics and action**

- Full comparable cost per accepted task = all applicable measured costs / accepted distinct attempted tasks; if no accepted task or a required cost/acceptance is unknown, mark the ratio unavailable. Convert to per 1,000 only for display. If denominators or scope differ, show quantities and unresolved evidence first.
- Assumed monthly accepted volume, eligible share, additional fixed cost, one-time migration cost; gross/net difference and payback: [Fill only when the full-cost inputs are known and comparable].
- One focused corrective change and retest: [Owner, unchanged frozen baseline, predeclared new version if any, independent sample, actual costs and date].
- Stop conditions, verified fallback, recovery owner and reconciliation steps: [Fill in].
- Final customer decision, decision owner, date and evidence of later adoption: [Pending until the customer confirms].

人工分项不覆盖 Switch Check 的原始输出；将其匿名 JSON 作为报告附录并明确手工指标及来源。按相同任务与币种、费用范围、依据及时间边界比较；未完成的复测、未回执和未知值明确列出。报告及关键证据在客户许可范围内交付。

## 7 P1 / P2 start conditions

P0 已准备好以上文件模板，保持原 199 美元服务范围并记录每单人工投入。首批只有自动客服的流程反馈，尚无客户业务样本或实际购买确认。继续 12 月 27 日、2027 年 1 月 3 日的原客户复核，在私有台账记录经真实样本确认的缺口、现有人工处理时间与客户反馈。

- P1 仅在合格外部客户确认实际流程及样本后择项推进多维标签和分项质量、费用组成和完整任务耗时、合格成本上限、可打印报告。若 CSV 转换成为实际重复负担，再评估所需格式的本地导入。保持现有 JSON v1、硬门槛、原始结果、隐私与公开 URL。每项启动前确认用户样本、必要反例、可判定验收及授权。
- P2 依赖已确认的专项需求和商业结果，按独立证据决定图结构专项、盲审流程自动化、授权的模型执行及持续回归。复用 P0 的人工模板和已上线基础能力，保留原商业门槛、来源周检、14 天只读运营试点和 GSC 节点。

本轮只完成文档和人工 P0 模板，没有新增运行功能、开发测试或生产发布。
