# 小橘英语角 · 四到六年级英语口语陪练

> Xiaoju English Corner — a local English speaking tutor for Chinese primary school students in Grades 4–6, with guided textbook practice and DeepSeek-powered voice chat.

一个给小学四、五、六年级孩子用的本地英语陪练网页，有两种模式：

- **课本陪练**：按冀教版（三起）新教材上册的单元主题，一问一答、留思考时间、给提示和星星。
- **AI 自由聊**：接 DeepSeek 语音 API，像打电话一样“你一句、我一句”地简单聊天——说完自动识别，AI 回答并朗读，读完自动继续听；也可以打字。

![首页](screenshots/ai_home_empty.jpg)

![AI 自由聊 · 英文下面带中文翻译](screenshots/ai_chat_zh.jpg)

> 课本陪练是内置引导对话，不调用大模型、没有 API 费用；AI 自由聊调用 DeepSeek，需要填有效的 API Key，按量计费。

## 功能亮点

- **免费课本陪练**：19 个话题、76 句对话，覆盖四到六年级上册主题；不扣分、不排名。
- **留思考时间**：每道题先朗读英文，再进入 5 / 8 / 12 秒思考时间，不抢答。
- **提示与中文对照**：不会时有句型和示范；英文问题下面默认显示中文翻译，可一键隐藏。
- **AI 语音自由聊**：DeepSeek ASR 语音识别 → `deepseek-flash` 对话 → DeepSeek TTS 朗读；说完自动停，读完自动继续听。
- **英文下面带中文翻译**：小橘的英文回复、孩子说的英文都有中文对照；TTS 只朗读英文，不中英混读。
- **小橘语速稍慢**：TTS 以 0.88 倍速播放并保持音调不变，适合小学阶段听辨。
- **可打字、可打断**：不方便说话或麦克风不可用时，可以直接打字；小橘说话时可点“打断小橘”。
- **家长设置**：思考时间、老师语速、学习进度、API Key 与音色、数据说明。
- **只在本机运行**：服务只监听 `127.0.0.1:8787`，API Key 只保存在本机。

## 快速开始

**环境要求**：Python 3.9+；现代浏览器（推荐 Chrome / Edge，需要麦克风权限）。项目只用 Python 标准库，**不需要 `pip install`**。

```bash
git clone https://github.com/dakuanda/xiaoju-english-tutor.git
cd xiaoju-english-tutor
python3 server.py
# 然后在浏览器打开 http://localhost:8787/
```

macOS 也可以直接双击 **`start.command`**（或 `打开小橘英语角.command`），会自动启动服务并用 Chrome 打开页面。

- 服务只监听本机 `127.0.0.1:8787`，不会暴露到局域网或公网。
- 可选环境变量：`XIAOJU_PORT`（改端口）、`XIAOJU_CONFIG_DIR`（改配置目录）、`DEEPSEEK_API_KEY`（不经过界面直接提供 Key）、`DEEPSEEK_BASE_URL`（调试/代理用）。
- 需要通过 `http://localhost:8787/` 打开；直接用 `file://` 打开无法调用本机 API 和麦克风。

## 配置 DeepSeek API Key（AI 自由聊）

1. 打开 [DeepSeek 开放平台](https://platform.deepseek.com/)，登录后进入 **API keys**，创建一个新的 Key；并确认账户有少量余额（ASR / TTS / Chat 都是按量计费）。
2. 在小橘英语角首页点 **AI 自由聊 → 先填 API Key**，或点右上角 ⚙️ → **AI 自由聊（DeepSeek 语音）**。
3. 粘贴 Key → 选音色（海星女声 / 暗潮男声）→ 点 **保存并测试**。测试会实际调用一次很短的 DeepSeek 对话和语音合成，成功后显示“连接正常”。
4. 关掉设置，回到首页点 **开始语音对话**；第一次会请求麦克风，点允许。

没有 DeepSeek Key 也可以正常使用**课本陪练**；AI 自由聊才需要 Key。

## AI 自由聊说明

- 点一下大麦克风开始说；安静约 1 秒后自动结束录音，不需要按发送。
- 语音链路：浏览器录音（WAV）→ DeepSeek ASR → `deepseek-flash` → DeepSeek TTS → 浏览器播放。
- 读完自动继续听下一句；可以点 **打断小橘**，也可以随时在输入框打字。
- AI 会按当前年级调整句子长短，尽量每次只回 1–2 句，并在最后追问一句。
- **中文翻译**：模型每次返回 `reply_en`（英文回复）、`reply_zh`（中文翻译）、`user_zh`（孩子这句话的中文意思）。前端会把翻译一起带入对话历史，服务端也会补全缺失的翻译，避免聊着聊着中文消失。
- **语速**：TTS 在浏览器里以 0.88 倍速播放（保持音调）；浏览器兜底朗读为 0.84 倍速。想调整可改 `ai-call.js` 顶部的 `AI_SPEECH_RATE`。
- **不是全双工**：这是“说完自动接话”的轮次式语音对话，不能一边听它说一边直接插话；要打断请点按钮。一轮通常 2–5 秒延迟。
- 孩子的英文或中文都可能被识别；孩子用中文说的句子本身已是中文，界面不会在下面重复加中文。

## 课本陪练

1. 首页选年级（四年级 / 五年级 / 六年级），再选一个单元；不知道选什么就点“帮我选一个话题”。
2. 小橘先读出一个英文问题，**英文问题下面默认显示中文翻译**（可点“🀄 隐藏中文”收起），读完进入**思考时间**（默认 8 秒，可在家长设置里改成 5 / 8 / 12 秒）。
3. 思考时间结束前回答按钮隐藏，小橘不会抢答；时间到了以后可以：
   - 点 **🎤 点一下，开始说**，说完再点一下结束；
   - 或直接在输入框里打字；
   - 不会时点 **💡 给点提示**（有句型和示范，可听示范）；
   - 想重听时点 **🔊 再听一遍**；
   - 不想聊这题时点 **↷ 跳过**。
4. 回答后小橘接一句回应，再出现“下一句”。一个话题 4 句对话，聊完有小结和星星，不扣分、不排名。

课本陪练的语音朗读/识别由浏览器提供；需要 Chrome，第一次用麦克风时会弹权限提示，可直接打字。

## 家长设置

右上角 ⚙️：

- **思考时间**：5 / 8 / 12 秒（课本陪练用，下一题生效）。
- **老师语速**：慢一点 / 正常（课本陪练的浏览器朗读用）。
- **学习进度**：清空小星星和聊过的记录。
- **AI 自由聊**：填/换/清空 DeepSeek API Key，选海星或暗潮音色，点“保存并测试”。
- **关于语音与数据**：说明哪些数据会发给 DeepSeek，见下。

![家长设置中的 AI 配置](screenshots/ai_settings_empty.jpg)

## 隐私与安全

- API Key 只保存在本机 `.xiaoju/ai_config.json`，文件权限 `600`；浏览器只拿到 `已配置 …后四位`，拿不到完整 Key。
- `.xiaoju/` 已写入 `.gitignore`，**不会提交到 GitHub**；请不要手动把 Key 提交或发到 issue/截图里。
- 静态服务会屏蔽 `.xiaoju`、`.py`、`.command` 等路径，Key 文件不会通过网页被下载。
- AI 自由聊会把语音/文字发送给 DeepSeek 用于识别、生成回答和朗读；对话历史只存在当前网页内存里，关掉页面就没了。课本陪练不上传。
- AI 回复通过 DeepSeek 的 `safety_check: high` 做了基础内容安全审核，系统提示也限制隐私、成人、暴力等话题；但 AI 仍可能说错，建议家长陪同使用，遇到不适合的内容直接结束对话。
- 如果不想在界面里保存 Key，也可以在启动前用环境变量 `DEEPSEEK_API_KEY` 提供。

## 费用

按 DeepSeek 官方计费（以官方页面为准）：

| 项目 | 参考价格 |
|---|---|
| 语音识别 ASR | 0.78 元 / 小时音频（限时 5 折 0.39 元） |
| 语音合成 TTS | 3 元 / 万字符（限时 5 折 1.5 元） |
| `deepseek-flash` 对话 | 按 token 计费，另计 |

一轮短对话（几秒录音 + 几十个 token + 几十个字符 TTS）通常只要几分钱以内；具体以 DeepSeek 账单为准。  
参考文档：[Chat Completions](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/)、[语音识别 ASR](https://api-docs.deepseek.com/zh-cn/guides/asr/)、[语音合成 TTS](https://api-docs.deepseek.com/zh-cn/guides/tts/)、[价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)。

## 内容范围与来源

- 四年级上册：School life / School rules / Sports / Jobs / Meet my family / More about me
- 五年级上册：School clubs / Sports games and safety / A better me / Countries / Cities and hometowns / What a wonderful trip!
- 六年级上册：Pocket money / How to solve problems / Volunteering / Going green / Holiday fun / Chinese festivals
- 共用：Free talk（How are you / after school / weekends / favourite food）

共 19 个话题、76 句对话；AI 自由聊则不按课本，按当前年级难度自由对话。

说明：

- 四年级单词与单元依据公开的冀教版（三起）四年级上册单词表整理（来源：[2026 冀教版三起四年级上册单词表](https://yyld.51jiaoxi.com/sishang/jjbsq_danci.html)）。
- 五、六年级单元标题按 2026–2027 学年冀教版（三起）新教材上册整理，参考：
  - [2026-2027 学年五年级英语上册同步备课系列（冀教版三起·新教材）](https://www.zxxk.com/docpack/3710952.html)
  - [2026-2027 学年六年级英语上册同步备课系列（冀教版三起·新教材）](https://www.zxxk.com/docpack/3710953.html)
  - [2026 冀教版三起五年级上册单词表](https://yyld.51jiaoxi.com/wushang/jjbsq_danci.html)
  - [2026 冀教版三起六年级上册单词表](https://yyld.51jiaoxi.com/liushang/jjbsq_danci.html)
  - 六年级 Unit 3 的最新新教材资料使用 **Volunteering**（如 [Unit 3 Volunteering Lesson 2](http://zy.21cnjy.com/26818073)）；如果孩子课本上写的是旧标题 `A better life`，可在 `content-g56.js` 里自行修改。
- 目前只做了**上册**（当前学期）。下册可以按同样结构继续加。
- 口语问题不是课本逐字原文，而是围绕各单元主题和核心句型设计的开放式对话；如果孩子的课本对某个单元有特定要求，可以直接改内容文件。

## 项目结构

| 文件 | 作用 |
|---|---|
| `index.html` | 页面结构 |
| `styles.css` / `ai.css` | 视觉、响应式布局、AI 语音页和设置样式 |
| `app.js` | 课本陪练：对话流程、思考计时、浏览器朗读/识别、星星、小结 |
| `ai-call.js` | AI 自由聊：录音/VAD、自动继续听、播放 TTS（0.88 倍速）、中文翻译显示、API Key 设置、打字兜底 |
| `content.js` / `content-g56.js` / `content-index.js` | 四到六年级课本陪练内容 |
| `server.py` | 本地静态服务 + DeepSeek ASR/Chat/TTS 代理（127.0.0.1:8787） |
| `start.command` / `打开小橘英语角.command` | macOS 双击启动器：启动服务并打开 Chrome |
| `favicon.svg` | 浏览器标签页的小橘图标 |
| `.xiaoju/ai_config.json` | **本机私密配置**：保存 DeepSeek API Key（权限 600；已 gitignore，不要分享/提交） |
| `screenshots/` | 界面截图（演示数据） |

改题目：直接在 `content.js` / `content-g56.js` 里改对应话题的 `q`、`zh`、`keywords`、`hint`、`sample`、`ack` 即可。  
想换 AI 人设或难度：改 `server.py` 里的 `system_prompt()`；想接其他模型/代理：改 `server.py` 的 `baseUrl` / `model`（当前按 DeepSeek 官方接口实现）。

## 开发与验证

- 纯 Python 标准库后端 + 原生 HTML/CSS/JS 前端，无构建步骤。
- 语音链路用本地模拟 DeepSeek 服务完整验证过（模拟麦克风采集 → VAD → WAV → ASR → Chat → TTS → 播放 → 自动继续听）。
- 使用真实 DeepSeek API 验证过：Chat 文本多轮对话、ASR 语音转写、TTS 朗读、中文翻译补全与多轮翻译保持。
- 目前主要在 macOS + Chrome 上验证；其他浏览器/系统可能需要调整。

## 已知限制 / 后续可做

- AI 自由聊需要有效的 DeepSeek API Key 和余额；Key 失效或额度用完时，在家长设置里换一个新的。
- 当前是“说完自动接话”，不是全双工；不能像真人电话那样同时抢话，插话需点“打断小橘”。若要真全双工，需要接支持实时音频流的 API（且成本更高）。
- 语音识别/合成依赖网络；网络不稳时“小橘在想…”会久一点或报错，可直接打字。
- AI 回复由模型生成，可能出错；请家长陪同，遇到不适合的内容直接结束对话。
- 对话历史只存在当前页面内存里，刷新/关闭页面后从开场白重新开始。
- 目前只含上册内容；还缺下册、音标/单词卡、录音回放、家长周报等。
- 只在 macOS 的 Chrome 上做过主要验证；手机/iPad 需要局域网访问或 PWA，可另外做。

## 支持这个项目

如果小橘英语角对你有帮助，可以在爱发电请作者喝杯咖啡：

**👉 [https://afdian.com/a/liuzhikuan](https://afdian.com/a/liuzhikuan)**

- 赞助用于 DeepSeek API 联调、内容维护，以及后续下册、听力内容等的开发。
- 不赞助也可以完整使用课本陪练；AI 自由聊需要自备 DeepSeek API Key。
- GitHub 仓库页面的 **Sponsor** 按钮也会跳转到这个页面。

## 非官方声明与 License

本项目是个人家庭学习项目，与 DeepSeek（深度求索）、冀教版教材出版方无关；教材名称仅用于说明内容范围。DeepSeek 是其各自权利人的商标/产品。

代码以 [MIT License](LICENSE) 开源；教材名称、第三方商标和 DeepSeek 服务本身不在本项目授权范围内。
