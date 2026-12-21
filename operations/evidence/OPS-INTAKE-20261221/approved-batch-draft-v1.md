# Pairvu 首轮历史补库 · 待审核草稿 v1

2026-12-21 北京时间首次正式 tick（02:00 前后，UTC 17:59，计划窗口内）。3/3 到期来源准时完成，实际 8 次传输、1 次共享响应、0 个失败/漏跑。首轮产生 958 个历史缺口事件及 976 个内部候选（451 渠道、209 官方量化、284 证据不足、28 别名/转发、4 版本快照）。字段本轮记录 42 个到期复核事件，暂无确认的实质变动。本批仅优先复核 12 月 10 日起近期具有独立用途的线索，历史全量仍待分批复核。

[精确候选 ID、源事件 ID、证据版本、快照哈希与运行数据](pilot-20261221-initial-history-gap-v1-evidence.json)。发现时间为 2026-12-21 北京时间 01:59，供应商发布日期另列。每款的归属判断基于官方独立原文，系统初始类别仍是聚合渠道线索，未调用 O3 decide 或 draft-review。以下所有价格均为 2026-12-21 核查的公开渠道价，未实际调用模型或付费。提议维护等级仅供审核，市场采用及独立效果仍缺数据。

## M1 · Mistral 5 Nano · v1

ID `pilot-20261221-m1-v1`。建议优先收录，暂定 A/B 级。Mistral AI 与 NVIDIA 合作预训练，Mistral 后训练；独立规模版本，正式发布 2026-12-17，公开预览。

- API `mistral-5-nano` / `mistral-5-0-nano`，95.2B 总参数、6.7B 激活，MoE；文本和图片输入、文本输出；官方标 1M context、256K 最大输出（共享预算及精确 token cap 复核后再启用估算），函数调用、结构化输出与批处理。
- Mistral API 公开标准价 USD/1M Token：输入 0.105、缓存输入 0.0125、输出 0.30。地区、优先/批量等另核。自部署成本未知。
- 权重为 NemoChonk-Nano-95B-A7B-Preview；许可采用 Mistral 5 Ecosystem Open-Weight License，商用及规模条件以原协议为准。不得套用普通 MIT；不声称无条件商业部署。
- 价值：低成本、多模态推理、高吞吐工作流，与现有 GPT-6 Luna、Gemini 4 Neon 等现有选型基线有比较需求；独立性能和真实账户可用性未测试。
- 来源：[发布](https://mistral.ai/news/mistral-5/) · [API 规格](https://docs.mistral.ai/models/mistral-5-nano) · [官方定价](https://docs.mistral.ai/inference/pricing) · [权重与许可](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview)

## M2 · Mistral 5 Flash · v1

ID `pilot-20261221-m2-v1`。建议优先收录，暂定 A/B 级。与 Nano 同一家族、独立规模、独立 API 名和价格，2026-12-17 公开预览。

- API `mistral-5-flash` / `mistral-5-0-flash`，422.1B 总参数、24.1B 激活，MoE；文本、图片输入、文本输出，官方标 1M context、256K 最大输出，函数调用、结构化输出、批处理。共享预算、精确 token cap 待核。
- Mistral API 公开标准价 USD/1M Token：输入 0.21、缓存输入 0.025、输出 0.60。自部署成本未知；其他地区及服务档位独立核价。
- 权重 NemoChonk-Flash-422B-A24B-Preview，Mistral 5 Ecosystem Open-Weight License。与 Nano 关联保留独立 ID。
- 价值：具有源明确的代码与 Agent 定位、较低托管价格和开源权重选择；厂商结果及条件可展示，Pairvu 无独立对照，不能据此排列性能胜负。
- 来源：[官方 API 发布说明](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview) · [规格](https://docs.mistral.ai/models/model-cards/mistral-5-flash) · [官方定价](https://docs.mistral.ai/inference/pricing) · [权重与许可](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview)

## M3 · INTELLECT-4 · v1

ID `pilot-20261221-m3-v1`。建议优先收录，暂定 A/B 级。Prime Intellect 于 2026-12-18 正式发布，OpenRouter 12-19 上架。它对 DeepSeek-V4-Flash-Base 进行独立后训练，作为有独立用途的衍生模型建立家族和上游关系，保留其独立 ID。

- 284B 总参数、13B 激活，MoE，文本输入输出；官方标 1M context（OpenRouter 1,048,576，上限 131,072 completion tokens 仅对应该托管渠道），低/高/最大推理档。
- MIT 权重 `PrimeIntellect/INTELLECT-4`，MXFP8，另有 BF16 制品。以 Prime Agent、持久代码执行及子任务委派为定位；自部署需兼容其自定义 renderer 与 harness，实际硬件成本未知。
- OpenRouter 付费 `prime-intellect/intellect-4`，USD/1M Token 输入 0.10、缓存读取 0.01、输出 0.40；免费路径另列、限制与隐私条件待核。原厂公开发布说明给出 Prime Inference 入口，精确直连价未取得可靠原始价格页，保持未知。
- 厂商公布 DeepSWE 1.1（58.0）、Terminal-Bench 2.1（81.0）、AutomationBench v1.0.6（74.5），最高推理档和自身 Prime Agent 环境；异构 harness 与厂商/第三方 score 不作横向绝对排名。Pairvu 未实测。
- 来源：[官方发布](https://www.primeintellect.ai/blog/intellect-4) · [权重/评测](https://huggingface.co/PrimeIntellect/INTELLECT-4) · [技术报告](https://www.primeintellect.ai/papers/intellect-4.pdf) · [OpenRouter 指定托管报价](https://openrouter.ai/prime-intellect/intellect-4)

## S1 · Nex-IC · v1

ID `pilot-20261221-s1-v1`。建议专业垂直档案，暂定 B/C；确认后优先级低于 M1–M3。Nex-AGI 在 DeepSeek-V4.1-Flash-1017 上针对半导体设计和验证进行后训练，支持工程图/文本和 EDA 工具流程。官方模型卡发布并具备可下载权重，OpenRouter 12-17 上架；上游精确首发日未从原始发布说明取得。

- 权重 `nex-agi/Nex-IC`、MIT；原厂建议最大 262,144 Token，文本/图片输入、文本输出。官方测试的自部署配置为 8×H200 与指定 vLLM 版本，不能据此推断最低显存、通用质量或用户权限。
- OpenRouter `nex-agi/nex-ic` 的 Nex AGI provisional 渠道，USD/1M Token 输入 0.60、输出 2.40、缓存读取 0.012；渠道需允许 provisional provider 的隐私设置，未调用或验证资格。原厂直连价和自托管价未知。
- 原厂 IC 专项评测如 HWE-Bench v1.1、CVDP Verified 可按条件展示；一般代码及其他任务的表现待测。不宣称适用于所有通用工作流。
- 来源：[官方权重、规格、评测](https://huggingface.co/nex-agi/Nex-IC) · [项目](https://github.com/sii-nex/Nex-IC) · [OpenRouter 指定渠道价格](https://openrouter.ai/nex-agi/nex-ic)

## S2 · Juice-1 · v1

ID `pilot-20261221-s2-v1`。建议设计工作流垂直档案，暂定 B/C，优先级低于 M1–M3。Juice AI 的研究预览模型面向页面、HTML 和视觉设计；12-16 官方确认 OpenRouter 接入，精确初始公开日待核，避免把网关日期当研发方首发。

- 官方异步设计 API 使用 `juice-1`，`juice-latest` 为动态别名；支持自然语言及参考图片、生成 HTML 和配图。自有 API 按设计和图片数量消耗美元 credits，无公开固定 token 价；原厂权重/参数规模未据原始模型卡确认。
- Vercel AI Gateway `juice/juice-1` 列出 32K context、32K 最大输出，USD/1M Token 输入 4、输出 22；缓存价未知，图片按输入 token。官网的每设计 credit 与托管 token 价分开展示。
- 价值：针对 coding agents 的视觉设计补充模型；评估需关注 HTML 成品、设计质量、资产及每个交付成本，不能使用通用编码分数断言设计优势。来源：[原厂说明](https://tryjuice.ai/manifesto) · [OpenRouter 接入](https://tryjuice.ai/blog/juice-on-openrouter) · [原厂 API](https://tryjuice.ai/platform/docs/generations) · [原厂计费条件](https://tryjuice.ai/pricing) · [Vercel 指定托管报价及上限](https://vercel.com/ai-gateway/models/juice/juice-1)

## L1 · Lyria 4 · v1（音乐品类）

ID `pilot-20261221-l1-v1`。Google DeepMind 于 12-15 公开，独立音乐生成与编辑模型。建议收录资料，独立公开品类适配待站长决定；这超出已成熟的文本任务评估口径，需确认类别、费用单位和适用任务后才开发上线。

- `lyria-4`，Gemini API 支持文本、纯器乐参考音频输入；生成约45秒至5分钟的48 kHz立体声音乐，可返回歌词和结构文本，支持局部/多轮及单音轨编辑。
- Gemini API 付费档每次请求 USD 0.10，免费档不支持，编辑每轮计费；安全过滤阻止且无音频返回的请求不计费。输出 token 数不代表费用。
- 权重未确认。公共档案须避免计入文本 token 价格排名、普通任务推荐或月度 token 估算；需单独定义音乐生成/编辑能力、音频条件、使用政策和评测。商业使用条件指向官方适用条款，不擅自作授权判断。
- 来源：[Google 发布](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/lyria-4/) · [官方模型卡](https://deepmind.google/models/model-cards/lyria-4/) · [Gemini API 指南](https://aistudio.google.com/docs/music-generation) · [官方 Lyria 4 定价](https://aistudio.google.com/docs/pricing#lyria-4)

## 其余线索和验收范围

- `scaledown/toolcall-fast:free`（X1）根据 [OpenRouter 精确资料](https://openrouter.ai/scaledown/toolcall-fast%3Afree) 同 Toolcall 的 CDM 权重，限制为 100K 输入以优化响应；当作通道/运行配置线索，待原厂进一步确认，暂不建议独立模型。免费价格按访问档/期限待核。
- Muse Glimmer 1.5 已发布，OpenRouter 今次渠道记录不重复算新档案；本轮未核实它与已发布 DeepInfra 价的范围关系。GPT-Live-1.2 已发布，专项首轮安排 09:00。Helium 仍为上期待审。DeepSeek V4.1 Flash 1214 已有档案，初始渠道上架与版本记录不算新收录。
- 其他历史条目分批留在内部候选队列，不声称本次已逐条核验。固定试点计量维持原来源和分母。单批采集只读，0 次生产写入或发布。

确认后以最新主产品提交另建独立文件/发布单元。M1/M2/M3 若获批准，开发需涵盖目录、详情、价格、依据、权重/部署、适用任务、六类任务判断、相关家族/上游关系、比较与 sitemap；新增研发方身份、来源关系和单价范围需独立验收。S1、S2 各为细分任务，分别确认。L1 先明确品类及计量边界。从现有 33 个正式档案做已确认范围增量兼容；不将数据倒灌入冻结 31 型号试点。保留所有历史价格/报告及不相关既有模型，按 GitHub-first 精确提交、独立验收及生产验证交付。

建议回复：确认 M1、M2、M3 v1（优先批次）；S1、S2 v1 是否同时确认；L1 v1 先明确音乐品类发布范围。各项 ID 和版本可独立确认、补证、暂缓或拒绝。
