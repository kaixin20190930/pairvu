# Pairvu 12月26日恢复采集｜待审 v1

核验截至 2026-12-26T00:50:02Z。原试点恢复执行 c9c405c3-8fb3-4f41-ae45-0d7d264048c8，首次观察北京时间 08:47。原始事件与证据版本见文末。两款新品、一项工具能力更新、一项历史补库。渠道上架日期与厂商正式发布时间分开记录。所有条目待站长逐项确认，未执行发布。

## N3 v1 · Kimi K3.2 Flash｜建议优先收录

月之暗面于 2026-12-25 发布，官方 Kimi Work、Kimi Code、Kimi.com、App 分批开放。新档案建议 A 级，标称 1,048,576 tokens，文本、图像及视频输入，文本输出，适合长文档、代码、多模态检索与高频 Agent 子任务。API ID `kimi-k3.2-flash`。原厂公开 API 仍待上线，权重计划后续开放。确切开放时间、许可、参数和输出上限待核。

- Kimi API 公布的未来价格为人民币/百万 token，输入 2、缓存命中 0.04、输出 8，缓存写入 5 分钟 2、1 小时 4。标为预告，不用于当前直连成本计算。
- OpenRouter `moonshotai/kimi-k3.2-flash` 页面已列 USD/百万 token 输入 0.30、缓存读取 0.006、输出 1.20。1 小时缓存档未提供。视频输入需用 base64，推理默认开启，账户可用性未实测。
- 建议上线模型页、目录、代码及多模态任务入口，渠道价格分开展示。原厂直连开放后复核价格与许可。依据 [发布公告](https://www.kimi.com/news/kimi-k3-2-flash) · [Kimi API 定价及开放状态](https://platform.kimi.com/docs/pricing/chat) · [OpenRouter](https://openrouter.ai/moonshotai/kimi-k3.2-flash)。

## N4 v1 · 腾讯 Hy4.1 flash｜建议优先收录

2026-12-24 发布，建议 A 级。独立权重 `tencent/Hy4.1-flash`，约 220B 总参数、12B 激活，文本/图片输入、文本输出，1,048,576 tokens 上下文。适合前端开发、文档处理、视觉理解、工具调用和桌面操作。Tencent Hy License，具体条款原文未能读取，部署限制待核。原厂直连 API ID 和原币种价格待核。

- OpenRouter `tencent/hy4.1-flash` 显示 1,048,576 上下文、最大 65,536 输出。USD/百万 token 输入/缓存读取/输出标价 0.07/0.003/0.281。当前 Tencent Cloud 路线 50% 折扣 0.035/0.0015/0.1405，DeepInfra 路线 20% 折扣 0.056/0.0024/0.2248。折扣有效期未披露，单列观察价并注明渠道及时间。
- 涉及模型目录、详情、部署条件、价格比较、任务筛选和成本计算。建议展示已核实的规格及分渠道报价。依据 [腾讯更新日志](https://hunyuan.tencent.com/model/hy-model/update-log) · [官方模型卡](https://huggingface.co/tencent/Hy4.1-flash) · [OpenRouter](https://openrouter.ai/tencent/hy4.1-flash)。

## U3 v1 · DeepSeek Search API｜建议更新工具能力和成本说明

2026-12-25 官方公告。独立 Search API 从文本网页检索扩展为文本检索、文搜图 `text_to_image` 和图搜图 `image_to_image`，结果含图片及文字。独立端点 `/v1/tools/search`。文本及图片检索同价，USD 0.75/1,000 次成功请求。两个文档变化事件关联同一项工具变更。模型本身的推理费率和版本未见结构化变化。

建议在 DeepSeek 相关详情页和检索任务说明增补独立工具入口及调用成本，模型 Token 计算与工具调用分开。独立搜索与模型内置工具的付费条件需分别核验，当前只确认独立 Search API。依据 [更新日志](https://api-docs.deepseek.com/updates/#search-api-now-supports-image-search) · [搜索指南](https://api-docs.deepseek.com/guides/search/) · [价目表](https://api-docs.deepseek.com/quick_start/pricing/)。

## 核验和发布范围

- N3 v1 · `candidate-12c9a493686386ea26014aee4f4b53bc3407add6c2c846e5fbc3b6a6c1c2545d` · 事件 `d8d5499426fd9c3a56e2b2c6b265571b5674dc896d325f2eeb583e018769caa9` · `evidence-7395709fc2b8a0c9d66d4a6e05e326c6364e702784a9fa19f9f5750b82c53520` · 来源快照 v5
- N4 v1 · `candidate-5ec2a291c55055ac817220ed44a1ba0805e72a332b43a52738ee5a910ebe99a2` · 事件 `3110bc1fb9711554534bfe581d5fa156d309b625817c860de9742a4c95dfce7a` · `evidence-17e04662e8105ed87dbf8ab21447ba6d5778185f51bc30921f09d89e0052a022` · 来源快照 v5
- U3 v1 · `candidate-9e05e3c42410a69b1d52e3b156d92156e7e16cfde3f15200239cb7562b7b1cb4` · 事件 `7d4455bd9a91e5ea94986ca6b7f2e68411fbb5e58fe9e647bb4c549a91a6cdd8` · `evidence-8508d3ed1230aa126dbfdf574b345f64a8694a13d09d15e052f3b57b2166cbd4` · 来源快照 v2
- U3 原始字段事件 `698f572d379a4824345846c6f856d17c64e449a6e1c5a1fb911da491580504c7` · 文档摘要 `f2d2922e5cabf342bb838c33230977e5f8237d7e54f31fd71558d7d226a86930`
- U3 原始字段事件 `4ad0601aa655c92f86445d525a6f854286c15e4515313072d7422abada0d8329` · 文档摘要 `a9ecf888de4c94bb7bd9705d7a1ab039f9a58fd6257c1435969a9d77776205ea`
