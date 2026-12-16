# Debug Session: site-startup-oom
- **Status**: [MITIGATED]
- **progress_status**: worker OOM reproduced; mitigation verified in initial and incremental builds; allocation trigger unresolved
- **Issue**: `npm start` finishes the initial Dumi/Webpack build and sometimes exits later with `FATAL ERROR: Reached heap limit`.
- **Evidence Source**: Existing local JSONL monitor logs
- **Evidence Directory**: `C:\Users\Liar\AppData\Local\Temp`
- **Log File**: `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-54032-1797309997986.jsonl`

## Reproduction Steps
1. Run `npm start` from the repository root.
2. Wait for Dumi/Webpack startup or abnormal exit.
3. Read the printed monitor log path and inspect process, memory, stdout, stderr, and exit events.

## Hypotheses & Verification
| ID | Hypothesis | Likelihood | Effort | Evidence |
|----|------------|------------|--------|----------|
| A | Dumi/Webpack worker reaches the Node V8 heap limit during compilation. | High | Low | Pending long-run OOM log; prior terminal snapshot confirms V8 heap limit failure. |
| B | Multiple Dumi/site instances are started and duplicate compilation causes the failure. | Medium | Low | Current run has one launcher, one Dumi CLI, and one forked worker. REJECTED for current run. |
| C | Trae/AI resource usage exhausts system memory and indirectly causes the Node failure. | Medium | Medium | Current run retained about 8.4 GiB free system memory; INCONCLUSIVE as a historical cause. |
| D | The launcher loses the useful stderr/exit evidence when the child exits. | High | Low | Instrumentation now persists stdout, stderr, exit code, signal, and periodic memory. CONFIRMED as an observability gap before this change. |

## Log Evidence
- `choerodon-ui-dev-54032-1797309997986.jsonl:1-4`: launcher and Dumi CLI started; child heap limit `4345298944` bytes.
- `...jsonl:5-12`: Dumi starts `forkedDev.js`; worker reaches `rss=259796992`, `heapUsed=168644808`; server reports `http://localhost:8000`.
- Prior terminal snapshot: V8 reports `Reached heap limit`, with process heap around 4.0 GiB; this establishes the failure signature but not the exact allocation site.

## Verification Conclusion
- Pre-fix: abnormal native V8 output could terminate the process without a persistent startup-to-exit record.
- Post-instrumentation: startup path is live and records process hierarchy, V8 heap limits, RSS, system memory, stdout/stderr, and exit events in a temp JSONL file outside the watched project tree.
- No memory-limit change is applied because the current successful run does not prove a safe heap-size increase is the root fix.

## Final Evidence Gate
- **Evidence Sources**: `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-*.jsonl`; terminal snapshot supplied by user.
- **progress_status**: reproduced; allocation trigger unresolved
- **Hypothesis Conclusions**: A CONFIRMED for worker heap exhaustion, REJECTED for the initial compilation as the immediate trigger; B REJECTED within the monitored process tree, independent instances unverified; C INCONCLUSIVE for indirect influence, no observed system-wide memory exhaustion; D CONFIRMED historically, stderr persistence now verified but the nested worker's exit status is still missing.

## 2026-12-15 recurrence
- Evidence: `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-26284-1797310393093.jsonl` and the matching terminal selection. Times below are UTC.
- Line 23: initial Webpack compile finished at 04:55:57 (5,385 modules). Worker PID 92324 then held about 1,050 MiB until 05:52, when the heap rose to about 1,710 MiB and leveled off again.
- 06:56–06:58: worker allocations fluctuated, reaching a sampled 2,830 MiB. No second completed compile is logged. Watch invalidation, compilation start, and allocation sources are not recorded, so the trigger and a retained-object leak remain unconfirmed.
- Lines 516–522: Dumi CLI PID 94912 sampled 3.86 GiB of free system memory about two seconds before the fatal stderr. Worker PID 92324 hit the V8 heap limit, with roughly 4,019 MB remaining after the last reported GC. CLI and launcher recorded code 0 for the CLI exit, not the worker exit.

## 2026-12-15 优化对照

- `98456` 的 worker 在首编成功后多次从约 1.2 GiB 冲到 3 GiB 以上并回落，尖峰期间 `external` 约 289 MiB。`96376` 的 worker 首编成功后也出现突增，最后一次 Mark-sweep 后仍有约 4023 MB 存活。两轮故障的 V8 JS stacktrace 为空。旧日志只有编译完成消息，无法区分未完成的编译与服务运行期的其他工作。
- 关闭开发源码映射前，带 Webpack 生命周期日志的 `84324` 中，worker 91648 首编完成时为 1060 MiB，首个定时样本为 1103 MiB。关闭后，`70920` 中 worker 83376 的对应数值为 658 MiB 和 684 MiB。两轮均为 5385 个模块，V8 堆上限保持 4345298944 字节。首编耗时分别约 173 s、229 s，单轮耗时受运行条件影响。
- `70920` 在不修改文件内容的情况下分别触发 TSX、demo Markdown、文档 Markdown、Less 增量构建，耗时约 5.5、18.7、17.4、5.1 s，全部成功。两次 Markdown 更新重编文档索引。末次增量后 heap 峰值约 1494 MiB，随后回落到约 752 MiB。Button 文档 HTTP 返回 200。
- `70920` 首编阶段的两份 `.heapprofile` 包含 Buffer 与 Less 解析栈。之后同一 worker（PID 83376）在最后一次增量构建约 49 分钟后再次 OOM。故障前采样 `heapUsed=4160737720`、`systemFree=4632080384` 字节。JSONL 第 865 行保留原始 V8 错误，第 870 行记录 `workerOom:true` 和 Dumi CLI 原始退出码 0。故障前 `.0.8.heapprofile` 样本见下文。
- 启动器通过模拟跨两段 stderr 的 V8 OOM、CLI 退出码为 0，验证对外返回 1，保留原始 CLI 退出码与 `workerOom` 标记。
- `master` 的 BiSheng 配置在开发下也开 source map。本机安装的 BiSheng 1.4.6 使用多个 Node 子进程解析 Markdown。Dumi 的定制文档和示例 loader 与 Webpack 编译共享 worker 的 V8 堆。两者缺少同负载全进程树的测量。
- 故障前仍有数 GiB 系统可用内存，现有记录支持 worker V8 达到自身堆上限。缺少将 Trae 或 AI 活动与故障前的具体分配关联起来的证据。

## 2026-12-15 watcher consolidation 验收

- 变更位于 `site-new/config/docs-routes.js`：自定义 Dumi 路由 watcher 从 6 组 glob 收敛为 4 组，合并 component 与 component-pro 的 index/demo glob，并仅匹配解析器实际消费的 locale changelog 和 article 输入。
- 扫描覆盖对照：变更前 6 个 watcher、981 项目录注册、273 个重叠目录；变更后 4 个 watcher、705 项目录注册、1 个重叠目录。两侧均发现 1,054 个 Markdown 文件；脚本验证当前解析器输入均在覆盖范围内。该静态 watcher 对照测量目录注册，不等同于堆峰值改善证明。
- 优化运行 `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-97072-1797341142239.jsonl`：worker PID 47432 首编 5,385 模块、耗时约 268 s、完成时 heapUsed 约 657 MiB、`indexBuilt: true`；首编期间曾采样约 1.78 GiB。运行至 21:50:25 时，已观察首编后 18.9 分钟（最后一次编译后 4 分钟），build 1–8 均成功、`indexBuilt: true`，首编后采样峰值约 1.63 GiB，末次约 1.61 GiB，410 个请求开始与完成计数一致，无 OOM 或退出记录。尚未达到历史约 49 分钟复发时长。
- 临时新增 article 与 demo 后路由表出现对应 doc/iframe 路由，Webpack build 2 成功且 `indexBuilt: true`；两个临时文件删除后 build 3 成功重编索引，临时路由消失。临时 article 与 iframe 请求均返回 HTTP 200。另对 `components/button/index.en-US.md` 做字节级可还原的短暂修改，build 5 成功、`indexBuilt: true`，组件页返回 HTTP 200，随后恢复原字节并通过 build 6。浏览器另验证现有 Third-Party Libraries 文档正常渲染；未验证临时页面的浏览器渲染。
- 浏览器打开现有 `/components/button` 页面显示 `Button` 与 `To trigger an operation.`。编辑 `components/button/index.en-US.md` 增加唯一标记后，浏览器正文出现该标记；还原后正文回到原文。对应 build 7 成功且 `indexBuilt:true`。长轮询因页面重载被中断，随后读取页面正文确认变更结果。
- 按分配栈是否经过 `readdirp` 汇总，复发轮次首编的 0.4 样本约 5 MiB，随后三个运行期样本约 1,156、1,958、2,487 MiB，最后一份约占总样本 73%。主要栈为 `_read → _formatEntry → lstat`。优化轮次首编的 0.4 样本约 1 MiB，在应用 Markdown 内容变更并恢复后的运行期样本仍出现约 404 MiB。采样时点及负载存在差异，不能据此量化优化前后的分配降幅。
- Umi 还会监听缺失的页面、布局、插件、配置和 mock 路径。Chokidar 回退到存在的父目录后，父目录事件可触发对其直接子项的重新枚举。自定义组件 glob 也仍可能扫入更深的目录。故障时的扫描根、watcher 实例及触发事件未捕获，下次复发可在 `FSWatcher.add` 与 `_readdirp` 按实例关联注册路径及扫描根，并用 `_handleRead` 区分初扫、缺失目标和事件重扫。
- 现有 `.heapprofile` 不含足以确认长期对象保留的证据；分配热点不自动等于泄漏。当前及历史失败记录中系统可用内存仍有数 GiB，因此不支持系统 RAM 耗尽为直接原因。没有证据将 Trae/AI 活动与特定 V8 分配路径关联。

## Final Evidence Gate (2026-12-15 continuation)

| Hypothesis | Conclusion | Evidence |
|---|---|---|
| 优化后启动能完成首次及增量文档索引编译。 | CONFIRMED（观测范围内） | 新 JSONL build 1、2、3、4、5 均 `errors:false`；Markdown 内容变化 build 5 `indexBuilt:true`。 |
| 路由 watcher 合并保持解析器输入覆盖，并减少重复目录注册。 | CONFIRMED | 对照脚本两侧各 1,054 个 Markdown；解析器输入 coverage assertion 通过；注册 981→705，重叠目录 273→1。 |
| watcher 合并已经消除长期 V8 OOM。 | INCONCLUSIVE | 当前 worker 仍运行，观察时段无 OOM；没有足够长的同条件前后运行对照，原故障延迟且间歇。 |
| 根因是持久对象泄漏或 Trae/AI 耗尽系统内存。 | INCONCLUSIVE（泄漏）/ REJECTED（系统 RAM 耗尽为本次直接原因） | heap profile 是 allocation sampling，不足以证明保留；故障记录显示系统仍有数 GiB 可用。 |

- **Evidence Sources**: 当前 JSONL `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-97072-1797341142239.jsonl`；watcher 对照输出；生成 route.tsx；直接 HTTP 状态码；字节级样本恢复检查。
- **progress_status**: 自定义 watcher 重复目录注册已减少；覆盖、增删路由、Markdown 增量重编和浏览器自动刷新均通过；长期 OOM 修复状态未证实。
- 本轮优化首编约 268 s，上一轮约 229 s。两轮的机器与缓存状态未做控制。
- PID 47432 最终观察到首编后 25.6 分钟，距离最后一次增量编译 10.7 分钟。首编后采样峰值为 1,740 MiB，末次为 780 MiB。用于关闭 inspector 的定时回调在该执行上下文中访问了未定义的 `require`，导致 worker 退出，launcher 记录 `workerOom:false`。该轮未达到历史上最后一次增量编译后约 49 分钟的复发时长。

## 启动时扫描归因

- 新进程通过 `C7N_DEV_WATCH_TRACE=1` 启用有界采样，并保留 `C7N_DEV_HEAP_PROFILE=1`。JSONL 为 `C:\Users\Liar\AppData\Local\Temp\choerodon-ui-dev-86876-1797343147598.jsonl`，worker PID 23288。每个采样窗口记录实际创建的扫描流、对应 watcher 和最多 12 个高频目录根。
- 启动期两个采样窗口分别记录 552 和 487 次扫描，高频目录来自基础组件、Pro 组件的自定义 Markdown watcher；例如 `components-pro/modal/demo` 在一窗扫描 34 次。首轮枚举还进入 `style` 与 `__tests__` 等目录。
- 截至北京时间 22:23:57，PID 23288 首编完成约 20 分钟：第 141 行的 build 1 成功且 `indexBuilt:true`，此后的空闲观察段未记录编译、失效、分配采样文件或退出。采样堆峰值 673.2 MiB，第 425 行为 655.4 MiB，267 个 HTTP 请求均完成。
- 首编后至首次增量前，7 个扫描窗口（第 210、222、231、299、404、415、427 行）共 17 次，均来自 changelog watcher（ID 27）对仓库根目录的非初始扫描，扫描窗口堆用量约 652–655 MiB。
- 在同一 worker 上按历史故障轮次顺序触碰 Button TSX、demo Markdown、文档 Markdown、Less 的修改时间，逐次等待编译并核对文件哈希。build 2–5 全部成功（第 438、446、455、463 行），两次 Markdown 均 `indexBuilt:true`。build 4 期间第 452 行的堆分配采样中，`readdirp` 栈约 2 MiB（总样本约 718 MiB），和历史故障前同类栈约 2,487 MiB 的分布不同。
- 末次增量完成于北京时间 22:25:15，完成时堆约 1,303.6 MiB。之后采样峰值 1,317.6 MiB，到 22:26:30（第 481 行，末次编译后 75 秒）回落至 753.3 MiB。期间只有 changelog watcher 的两次根目录扫描（第 479 行），无新编译或退出。历史故障是末次增量后约 49 分钟；本轮继续保留进程和采样，延迟 OOM 的触发根目录和是否复发仍未确认。
- 将 component `index`/`demo` glob 分开以排除 `style`、`__tests__` 的一次覆盖等价试验，旧模式 697 次扫描，新模式 968 次扫描，Markdown 文件集相同（各 1,054）。增加扫描流的试验已撤销。
