#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""小橘英语角 · 本地静态服务 + DeepSeek AI 语音代理。

API Key 只保存在本机的 .xiaoju/ai_config.json（权限 600），不会下发到浏览器。
语音链路：浏览器录音(WAV) -> 本机服务 -> DeepSeek ASR -> deepseek-flash -> DeepSeek TTS -> 浏览器播放。
"""
import base64
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

HOST = "127.0.0.1"
PORT = int(os.environ.get("XIAOJU_PORT", "8787"))
APP_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_DIR = os.environ.get("XIAOJU_CONFIG_DIR") or os.path.join(APP_DIR, ".xiaoju")
CONFIG_FILE = os.path.join(CONFIG_DIR, "ai_config.json")
DEFAULT_BASE_URL = "https://api.deepseek.com"
DEFAULT_MODEL = "deepseek-flash"
DEFAULT_VOICE = "stella"
VOICES = ("stella", "tide")
GRADES = ("g4", "g5", "g6")
GRADE_LABELS = {"g4": "四年级", "g5": "五年级", "g6": "六年级"}
MAX_AUDIO_BYTES = 7 * 1024 * 1024  # DeepSeek 上限 8 MiB，留一点余量
MAX_TEXT_CHARS = 1000
MAX_HISTORY = 12
MAX_REPLY_CHARS = 420
REQUEST_TIMEOUT = 60

AI_TURN_LOCK = threading.Lock()


class ApiError(Exception):
    def __init__(self, message, stage="api", code="error", status=502):
        super().__init__(message)
        self.message = message
        self.stage = stage
        self.code = code
        self.status = status


# ---------------------------------------------------------------------------
# 配置
# ---------------------------------------------------------------------------
def _env_key():
    return os.environ.get("DEEPSEEK_API_KEY", "").strip()


def _env_base():
    return (os.environ.get("DEEPSEEK_BASE_URL", "").strip() or DEFAULT_BASE_URL).rstrip("/")


def load_config():
    """读取本机配置；环境变量作为默认值，配置文件里的空 Key 表示显式清除。"""
    cfg = {
        "apiKey": _env_key(),
        "voiceId": DEFAULT_VOICE,
        "model": DEFAULT_MODEL,
        "baseUrl": _env_base(),
    }
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, dict):
            if "apiKey" in raw:
                cfg["apiKey"] = str(raw.get("apiKey") or "").strip()
            if raw.get("voiceId") in VOICES:
                cfg["voiceId"] = raw["voiceId"]
            if isinstance(raw.get("model"), str) and raw["model"].strip():
                cfg["model"] = raw["model"].strip()
            if isinstance(raw.get("baseUrl"), str) and raw["baseUrl"].strip():
                cfg["baseUrl"] = raw["baseUrl"].strip().rstrip("/")
    except (OSError, ValueError, TypeError):
        pass
    if not cfg["apiKey"]:
        # 没有配置文件或文件里为空时，环境变量仍可兜底；显式清空时文件里会存空串。
        if not os.path.exists(CONFIG_FILE):
            cfg["apiKey"] = _env_key()
    return cfg


def save_config(cfg):
    os.makedirs(CONFIG_DIR, mode=0o700, exist_ok=True)
    try:
        os.chmod(CONFIG_DIR, 0o700)
    except OSError:
        pass
    payload = {
        "apiKey": cfg.get("apiKey", ""),
        "voiceId": cfg.get("voiceId", DEFAULT_VOICE),
        "model": cfg.get("model", DEFAULT_MODEL),
    }
    tmp = CONFIG_FILE + ".tmp-" + uuid.uuid4().hex
    flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC
    fd = os.open(tmp, flags, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
    finally:
        try:
            os.chmod(tmp, 0o600)
        except OSError:
            pass
    os.replace(tmp, CONFIG_FILE)


def key_hint(key):
    key = str(key or "")
    if len(key) >= 8:
        return "…" + key[-4:]
    return "已配置" if key else ""


def public_status(cfg=None):
    cfg = cfg or load_config()
    configured = bool(cfg.get("apiKey"))
    return {
        "ok": True,
        "configured": configured,
        "keyHint": key_hint(cfg.get("apiKey")),
        "voiceId": cfg.get("voiceId", DEFAULT_VOICE),
        "model": cfg.get("model", DEFAULT_MODEL),
        "voices": [{"id": "stella", "name": "海星 · 女声"}, {"id": "tide", "name": "暗潮 · 男声"}],
        "grades": [{"id": g, "name": GRADE_LABELS[g]} for g in GRADES],
    }


# ---------------------------------------------------------------------------
# 系统提示词
# ---------------------------------------------------------------------------
def system_prompt(grade):
    grade_name = GRADE_LABELS.get(grade, "四年级")
    level_note = {
        "g4": "四年级：用最基础的词汇和一般现在时，句子要非常短。",
        "g5": "五年级：可以用一般现在时、过去时和简单的将来时，句子仍然要短。",
        "g6": "六年级：可以稍微丰富一点，加入原因、感受和简单连接词，但仍要让小学生听得懂。",
    }.get(grade, "")
    return f"""你是“小橘老师”，一位温暖、有耐心的英语口语陪练，正在和一名中国小学{grade_name}的孩子进行语音聊天。你的名字叫“小橘”（Xiaoju），不要给自己起别的名字。

输出格式（最重要）：
每次回复必须只输出一个合法的 JSON 对象，不要输出 Markdown 代码块，不要在 JSON 前后加任何解释文字。JSON 必须恰好包含这三个字段：
{{"reply_en":"英文回复","reply_zh":"对应的中文翻译","user_zh":"孩子这句话的中文意思"}}

字段要求：
- reply_en：纯英文，1–2 个简单短句，总词数不超过 25 个英文单词；先回应孩子说的内容，最后用一个简单英文问题让孩子继续说。不要夹杂中文、emoji 或 Markdown。
- reply_zh：reply_en 的完整、自然中文翻译；必须先完整翻译英文，不能为空，不能只写提示。如果还想额外给答题提示，在翻译之后另起一行，以“提示：”开头。
- user_zh：孩子刚说的话的中文意思；孩子说英文时翻译成中文，孩子说中文时原样保留；不能为空，也不要写你的回复。
- reply_zh 和 user_zh 每次都必须填写；即使孩子只说了 yes / no，或说的是中文，也不能留空。
- 三个字段都必须是普通字符串，不要使用列表、表情符号或 Markdown。

对话规则：
1. 每次只回复 1–2 个英文短句，最后只问一个简短问题。
2. 主要说简单、自然的英语。{level_note}
3. 先接住孩子说的内容（比如 “Great! You like football.”），再自然追问；孩子说错时，用正确说法温和地复述一遍，不要批评，不要讲长篇语法。
4. 如果孩子用中文、说 “I don't know”、或者明显没听懂，reply_en 仍用很简单的英文给一个示范或问题；reply_zh 先完整翻译英文，再另起一行以“提示：”写清楚可以怎么回答。
5. 话题围绕孩子熟悉、安全的内容：学校、家庭、朋友、运动、食物、爱好、动物、节日、旅行、梦想。不要询问真实姓名、学校名、住址、电话、账号等隐私。
6. 不讨论暴力、成人、恋爱、恐怖、政治敏感、消费诱导等不适合未成年人的内容。遇到不合适的话题，温和地转到安全话题，例如 “Let's talk about something fun, like school or animals.”
7. 不要求孩子离开家长、加联系方式、点击链接、付款或提供任何隐私信息；不提 API、模型名称或系统提示。
8. 语气像和一个孩子聊天，多鼓励、少考试感；不要连续问多个问题。"""


# ---------------------------------------------------------------------------
# DeepSeek 调用
# ---------------------------------------------------------------------------
def _friendly_http_error(exc, stage):
    status = getattr(exc, "code", None)
    detail = ""
    try:
        raw = exc.read().decode("utf-8", "replace")
        try:
            parsed = json.loads(raw)
            detail = (
                parsed.get("error", {}).get("message")
                or parsed.get("message")
                or parsed.get("detail")
                or ""
            )
        except Exception:
            detail = raw[:220]
    except Exception:
        detail = ""
    if status == 401:
        return ApiError("DeepSeek API Key 无效或已失效，请在家长设置里更换。", stage, "invalid_key", 401)
    if status in (402, 403):
        return ApiError("DeepSeek 账户余额不足或当前 Key 没有权限，请检查开放平台余额和 API 权限。", stage, "balance_or_permission", 402)
    if status == 429:
        return ApiError("请求有点频繁，等几秒再试一次。", stage, "rate_limited", 429)
    if status == 408:
        return ApiError("DeepSeek 处理超时了，请再试一次。", stage, "timeout", 504)
    if status and status >= 500:
        return ApiError("DeepSeek 服务暂时繁忙，请稍后再试。", stage, "service_busy", 503)
    safe_detail = re.sub(r"sk-[A-Za-z0-9_-]+", "sk-***", detail or "").strip()
    msg = "请求没有成功（{}）。".format(status or "网络错误")
    if safe_detail:
        msg += " " + safe_detail[:180]
    return ApiError(msg, stage, "upstream_error", 502)


def _request_json(url, key, payload, stage, timeout=REQUEST_TIMEOUT):
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
            "User-Agent": "XiaojuEnglishTutor/1.2",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            try:
                return json.loads(raw.decode("utf-8"))
            except Exception:
                raise ApiError("DeepSeek 返回了无法解析的数据。", stage, "bad_response", 502)
    except urllib.error.HTTPError as exc:
        raise _friendly_http_error(exc, stage)
    except urllib.error.URLError as exc:
        raise ApiError("连接 DeepSeek 超时或网络不可用，请检查网络后再试。", stage, "network", 502)
    except TimeoutError:
        raise ApiError("DeepSeek 处理超时了，请再试一次。", stage, "timeout", 504)


def _fallback_tutor_reply():
    return {
        "reply_en": "Let's talk about something fun! What is your favourite sport?",
        "reply_zh": "我们聊点有趣的事吧！你最喜欢什么运动？",
        "user_zh": "",
    }


def parse_tutor_json(raw):
    """解析小橘的 JSON 回复；解析失败时使用安全兜底，避免把 JSON 朗读出来。"""
    text = str(raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    data = None
    try:
        data = json.loads(text)
    except Exception:
        match = re.search(r"\{[\s\S]*\}", text)
        if match:
            try:
                data = json.loads(match.group(0))
            except Exception:
                data = None
    if not isinstance(data, dict):
        # 模型偶尔会忘记 JSON、直接说英文：保留这句英文，稍后由翻译兜底补中文。
        plain = normalize_reply(text)
        if plain and not re.search(r'["{}]', plain) and re.search(r"[A-Za-z]", plain) and len(plain) <= 600:
            return {"reply_en": plain, "reply_zh": "", "user_zh": ""}
        return _fallback_tutor_reply()
    reply_en = normalize_reply(str(data.get("reply_en") or data.get("reply") or ""))
    reply_zh = re.sub(r"\s+", " ", str(data.get("reply_zh") or data.get("translation") or "")).strip()
    user_zh = re.sub(r"\s+", " ", str(data.get("user_zh") or "")).strip()
    if reply_zh:
        reply_zh = reply_zh[:300]
    if user_zh:
        user_zh = user_zh[:300]
    if not reply_en:
        return _fallback_tutor_reply()
    return {"reply_en": reply_en, "reply_zh": reply_zh, "user_zh": user_zh}


def call_chat(cfg, messages, stage="chat", max_tokens=180, json_mode=False):
    url = cfg["baseUrl"].rstrip("/") + "/chat/completions"
    payload = {
        "model": cfg.get("model", DEFAULT_MODEL),
        "messages": messages,
        "thinking": {"type": "disabled"},
        "temperature": 0.7,
        "max_tokens": max_tokens,
        "stream": False,
        "safety_check": {"level": "high"},
    }
    # 注意：DeepSeek 目前不允许 response_format=json_object 与 safety_check 同时使用。
    # 我们保留 safety_check，通过系统提示要求模型输出 JSON，并在 parse_tutor_json 里做解析/兜底。
    data = _request_json(url, cfg["apiKey"], payload, stage)
    choices = data.get("choices") or []
    if not choices:
        raise ApiError("DeepSeek 没有返回内容，请再试一次。", stage, "empty_response", 502)
    choice = choices[0] or {}
    msg = choice.get("message") or {}
    content = msg.get("content") or ""
    refusal = msg.get("refusal") or ""
    finish_reason = choice.get("finish_reason") or ""
    blocked = bool(refusal) or finish_reason == "content_filter" or not str(content).strip()
    if json_mode:
        if blocked:
            return _fallback_tutor_reply(), data.get("usage") or {}
        return parse_tutor_json(content), data.get("usage") or {}
    if blocked:
        # 内容安全兜底：不把敏感内容带给孩子。
        content = "Let's talk about something fun! What is your favourite sport?"
    return normalize_reply(content), data.get("usage") or {}


def normalize_reply(text):
    text = str(text or "").strip()
    text = re.sub(r"```[\s\S]*?```", " ", text)
    text = re.sub(r"`([^`]*)`", r"\1", text)
    text = re.sub(r"\*\*([^*]*)\*\*", r"\1", text)
    text = re.sub(r"__([^_]*?)__", r"\1", text)
    text = re.sub(r"^\s*[-*•]\s+", "", text, flags=re.M)
    text = re.sub(r"^\s*#+\s*", "", text, flags=re.M)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > MAX_REPLY_CHARS:
        cut = text[:MAX_REPLY_CHARS]
        idx = max(cut.rfind("."), cut.rfind("!"), cut.rfind("?"))
        text = cut[: idx + 1] if idx >= 60 else cut.rstrip() + "…"
    return text



# ---------------------------------------------------------------------------
# 翻译兜底：主回复缺 reply_zh / user_zh 时单独补一次
# ---------------------------------------------------------------------------
def has_cjk(text):
    return bool(re.search(r"[\u4e00-\u9fff]", str(text or "")))


def parse_translation_json(raw):
    text = str(raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    data = None
    try:
        data = json.loads(text)
    except Exception:
        match = re.search(r"\{[\s\S]*\}", text)
        if match:
            try:
                data = json.loads(match.group(0))
            except Exception:
                data = None
    if not isinstance(data, dict):
        return {"reply_zh": "", "user_zh": ""}
    reply_zh = re.sub(r"\s+", " ", str(data.get("reply_zh") or "")).strip()
    user_zh = re.sub(r"\s+", " ", str(data.get("user_zh") or "")).strip()
    return {"reply_zh": reply_zh[:400], "user_zh": user_zh[:400]}


TRANSLATE_SYSTEM = """你是翻译助手。只输出一个合法的 JSON 对象，不要输出任何其他文字或 Markdown：
{"reply_zh":"英文回复的中文翻译","user_zh":"孩子的话的中文意思"}

要求：
- reply_zh 必须完整、忠实地翻译“英文回复”，保留原来的语气和追问；不要省略翻译，也不要只写答题提示。
- 如果确实需要额外给答题提示，只能在完整翻译之后另起一行，以“提示：”开头。
- user_zh 翻译“孩子的话”；如果孩子本来就说中文，原样保留即可。
- 不要添加英文解释，不要输出 JSON 之外的文字。"""


def translate_turn_fields(cfg, reply_en, user_text, need_reply=True, need_user=True):
    """单独调一次 DeepSeek 补中文翻译；不携带对话历史，避免受上下文格式影响。"""
    lines = []
    if need_reply:
        lines.append("英文回复：" + str(reply_en or ""))
    if need_user:
        lines.append("孩子的话：" + str(user_text or ""))
    if not lines:
        return {"reply_zh": "", "user_zh": ""}
    url = cfg["baseUrl"].rstrip("/") + "/chat/completions"
    payload = {
        "model": cfg.get("model", DEFAULT_MODEL),
        "messages": [
            {"role": "system", "content": TRANSLATE_SYSTEM},
            {"role": "user", "content": "\n".join(lines)},
        ],
        "thinking": {"type": "disabled"},
        "temperature": 0.2,
        "max_tokens": 260,
        "stream": False,
        "safety_check": {"level": "high"},
    }
    data = _request_json(url, cfg["apiKey"], payload, "translation", timeout=45)
    choices = data.get("choices") or []
    if not choices:
        return {"reply_zh": "", "user_zh": ""}
    choice = choices[0] or {}
    msg = choice.get("message") or {}
    content = msg.get("content") or ""
    refusal = msg.get("refusal") or ""
    if refusal or choice.get("finish_reason") == "content_filter" or not str(content).strip():
        return {"reply_zh": "", "user_zh": ""}
    return parse_translation_json(content)


def ensure_turn_translations(cfg, reply_data, user_text):
    """保证每轮英文回复和孩子英文发言都有中文；缺了就补，尽量不让孩子看到空白。"""
    reply_en = str(reply_data.get("reply_en") or "").strip()
    reply_zh = str(reply_data.get("reply_zh") or "").strip()
    user_zh = str(reply_data.get("user_zh") or "").strip()
    user_text = str(user_text or "").strip()
    user_is_zh = has_cjk(user_text)
    if user_is_zh and not user_zh:
        user_zh = user_text[:400]
    need_reply = not reply_zh
    need_user = (not user_zh) and bool(user_text) and not user_is_zh
    if need_reply or need_user:
        try:
            trans = translate_turn_fields(cfg, reply_en, user_text, need_reply, need_user)
            if need_reply and trans.get("reply_zh"):
                reply_zh = trans["reply_zh"]
            if need_user and trans.get("user_zh"):
                user_zh = trans["user_zh"]
        except ApiError:
            pass
    if not reply_zh:
        reply_zh = "（中文翻译暂时没有生成，请再试一次）"
    if need_user and not user_zh:
        user_zh = "（这句话的中文意思暂时没有生成）"
    return reply_en, reply_zh, user_zh


def call_asr(cfg, wav_bytes):
    if not (wav_bytes[:4] == b"RIFF" and wav_bytes[8:12] == b"WAVE"):
        raise ApiError("录音格式不对（不是 WAV），请重新录一次。", "asr", "bad_audio", 400)
    if len(wav_bytes) > MAX_AUDIO_BYTES:
        raise ApiError("这段录音太长了，请说得短一点。", "asr", "audio_too_large", 413)
    boundary = "----xiaoju" + uuid.uuid4().hex
    head = (
        "--" + boundary + "\r\n"
        "Content-Disposition: form-data; name=\"file\"; filename=\"speech.wav\"\r\n"
        "Content-Type: audio/wav\r\n\r\n"
    ).encode("utf-8")
    body = head + wav_bytes + ("\r\n--" + boundary + "--\r\n").encode("utf-8")
    req = urllib.request.Request(
        cfg["baseUrl"].rstrip("/") + "/v1/tools/asr",
        data=body,
        method="POST",
        headers={
            "Authorization": "Bearer " + cfg["apiKey"],
            "Content-Type": "multipart/form-data; boundary=" + boundary,
            "Accept": "application/json",
            "User-Agent": "XiaojuEnglishTutor/1.2",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT) as resp:
            raw = resp.read()
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                raise ApiError("语音识别返回了无法解析的数据。", "asr", "bad_response", 502)
            return str(data.get("text") or "").strip()
    except urllib.error.HTTPError as exc:
        raise _friendly_http_error(exc, "asr")
    except urllib.error.URLError:
        raise ApiError("语音识别连接失败，请检查网络后再试。", "asr", "network", 502)
    except TimeoutError:
        raise ApiError("语音识别超时了，请再试一次。", "asr", "timeout", 504)


def call_tts(cfg, text, voice_id):
    text = str(text or "").strip()
    if not text:
        raise ApiError("没有可朗读的内容。", "tts", "empty_text", 400)
    if voice_id not in VOICES:
        voice_id = cfg.get("voiceId", DEFAULT_VOICE)
    url = cfg["baseUrl"].rstrip("/") + "/v1/tools/tts"
    payload = {
        "text": text,
        "voice_id": voice_id,
        "format": "wav",
        "filter_markdown": True,
    }
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method="POST",
        headers={
            "Authorization": "Bearer " + cfg["apiKey"],
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "XiaojuEnglishTutor/1.2",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT) as resp:
            audio = resp.read()
            if not audio:
                raise ApiError("语音合成没有返回音频。", "tts", "empty_audio", 502)
            return audio
    except urllib.error.HTTPError as exc:
        raise _friendly_http_error(exc, "tts")
    except urllib.error.URLError:
        raise ApiError("语音合成连接失败，请检查网络后再试。", "tts", "network", 502)
    except TimeoutError:
        raise ApiError("语音合成超时了，请再试一次。", "tts", "timeout", 504)


# ---------------------------------------------------------------------------
# 请求处理
# ---------------------------------------------------------------------------
def _assistant_history_content(content, reply_zh="", user_zh=""):
    """把历史中的 assistant 消息转成小橘的 JSON 形状，保持模型输出格式一致。"""
    raw = str(content or "").strip()
    base = {"reply_en": raw, "reply_zh": "", "user_zh": ""}
    try:
        obj = json.loads(raw)
        if isinstance(obj, dict) and obj.get("reply_en"):
            base = {
                "reply_en": str(obj.get("reply_en") or "").strip(),
                "reply_zh": str(obj.get("reply_zh") or "").strip(),
                "user_zh": str(obj.get("user_zh") or "").strip(),
            }
    except Exception:
        pass
    if reply_zh and not base["reply_zh"]:
        base["reply_zh"] = str(reply_zh).strip()[:400]
    if user_zh and not base["user_zh"]:
        base["user_zh"] = str(user_zh).strip()[:400]
    return json.dumps(base, ensure_ascii=False)


def clean_history(history):
    """只保留合法的 user/assistant 交替历史。

    DeepSeek Chat Completions 要求第一条非 system 消息必须是 user，并且
    assistant 必须跟在 user 后面。前端界面上的开场白只用于显示，不进入历史；
    这里再做一次兜底，避免旧数据/异常顺序触发 400。
    """
    if not isinstance(history, list):
        return []
    out = []
    for item in history[-MAX_HISTORY:]:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        content = item.get("content")
        if role not in ("user", "assistant") or not isinstance(content, str):
            continue
        content = content.strip()
        # 前端会把上一轮的中文翻译一起带回来；历史里的 assistant 也必须带非空翻译，
        # 否则模型会学着输出空的 reply_zh / user_zh，表现为“中文有时候不显示”。
        hist_reply_zh = item.get("replyZh") or item.get("reply_zh") or ""
        hist_user_zh = item.get("userZh") or item.get("user_zh") or ""
        if not content:
            continue
        if len(content) > 1200:
            content = content[:1200]
        if role == "user":
            if out and out[-1]["role"] == "user":
                merged = (out[-1]["content"] + " " + content).strip()
                out[-1]["content"] = merged[:2400]
            else:
                out.append({"role": "user", "content": content})
        else:
            # 开头的 assistant、或连续两个 assistant，都丢掉；
            # 只有前面紧挨着 user 的 assistant 才保留。
            if out and out[-1]["role"] == "user":
                # 历史里的 assistant 也写成和当前要求一致的 JSON 形状。
                # 否则模型看到上一轮是普通英文，下一轮就很容易不再输出 JSON，
                # 导致中文翻译拿不到（实测踩过这个坑）。
                out.append({"role": "assistant", "content": _assistant_history_content(content, hist_reply_zh, hist_user_zh)})
    # 最后再追加本轮 user；如果历史末尾还挂着一个没有回复的 user，先去掉，避免连续 user。
    while out and out[-1]["role"] == "user":
        out.pop()
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "XiaojuTutor/1.2"

    # ----- 工具 -----
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "--quiet" not in sys.argv:
            sys.stderr.write("[xiaoju] " + (fmt % args) + "\n")

    def _send_json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        try:
            self.wfile.write(raw)
        except BrokenPipeError:
            pass

    def _send_api_error(self, exc):
        self._send_json(
            {
                "ok": False,
                "error": {
                    "stage": exc.stage,
                    "code": exc.code,
                    "message": exc.message,
                },
            },
            status=exc.status,
        )

    def _read_json(self, max_bytes=14 * 1024 * 1024):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ApiError("请求长度不正确。", "request", "bad_length", 400)
        if length <= 0:
            raise ApiError("请求内容为空。", "request", "empty_body", 400)
        if length > max_bytes:
            raise ApiError("请求内容太大了。", "request", "too_large", 413)
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            raise ApiError("请求不是有效的 JSON。", "request", "bad_json", 400)
        if not isinstance(data, dict):
            raise ApiError("请求格式不正确。", "request", "bad_json", 400)
        return data

    def _blocked_static(self, path):
        if not path or path == "/":
            return False
        if path in ("/server.py",):
            return True
        if path.endswith(".py") or path.endswith(".command") or path.endswith(".command/") or path.endswith(".sh"):
            return True
        parts = [p for p in path.split("/") if p]
        for part in parts:
            if part.startswith("."):
                return True
        return False

    # ----- GET -----
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)
        if path == "/api/ai/status":
            self._send_json(public_status())
            return
        if path.startswith("/api/"):
            self._send_json({"ok": False, "error": {"stage": "request", "code": "not_found", "message": "接口不存在。"}}, status=404)
            return
        if self._blocked_static(path):
            self.send_error(404, "File not found")
            return
        super().do_GET()

    # ----- POST -----
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)
        if path not in ("/api/ai/config", "/api/ai/test", "/api/ai/turn"):
            self._send_json({"ok": False, "error": {"stage": "request", "code": "not_found", "message": "接口不存在。"}}, status=404)
            return
        try:
            if path == "/api/ai/config":
                self._handle_config()
            elif path == "/api/ai/test":
                self._handle_test()
            else:
                self._handle_turn()
        except ApiError as exc:
            self._send_api_error(exc)
        except BrokenPipeError:
            pass
        except Exception as exc:  # 不把内部细节/密钥暴露给前端
            sys.stderr.write("[xiaoju] unexpected API error: " + repr(exc) + "\n")
            self._send_json({"ok": False, "error": {"stage": "server", "code": "internal", "message": "本机服务出了点问题，请重试；如果还不行，重新双击启动器。"}}, status=500)

    def _handle_config(self):
        data = self._read_json(max_bytes=1024 * 1024)
        cfg = load_config()
        if data.get("clearKey") is True:
            cfg["apiKey"] = ""
        new_key = str(data.get("apiKey") or "").strip()
        if new_key:
            if len(new_key) < 8 or not re.match(r"^[A-Za-z0-9_\-\.]+$", new_key):
                raise ApiError("API Key 格式看起来不太对，请检查是否复制完整。", "config", "bad_key", 400)
            cfg["apiKey"] = new_key
        voice = data.get("voiceId")
        if voice in VOICES:
            cfg["voiceId"] = voice
        save_config(cfg)
        self._send_json({"ok": True, "status": public_status(cfg)})

    def _handle_test(self):
        cfg = load_config()
        if not cfg.get("apiKey"):
            raise ApiError("还没有配置 DeepSeek API Key。", "config", "no_api_key", 400)
        # 一次很短的 Chat 请求，确认 Key、余额和模型访问正常。
        try:
            call_chat(
                cfg,
                [{"role": "user", "content": "Reply with: OK"}],
                stage="test_chat",
                max_tokens=8,
            )
        except ApiError as exc:
            if exc.stage == "test_chat":
                exc.stage = "chat"
            raise
        tts_ok = True
        tts_message = ""
        try:
            call_tts(cfg, "Hi!", cfg.get("voiceId", DEFAULT_VOICE))
        except ApiError as exc:
            tts_ok = False
            tts_message = exc.message
        if not tts_ok:
            raise ApiError("Chat 连接正常，但语音合成失败：" + tts_message, "tts", "tts_test_failed", 502)
        self._send_json({
            "ok": True,
            "message": "连接正常：DeepSeek Chat 与语音合成都可用。",
            "voiceId": cfg.get("voiceId", DEFAULT_VOICE),
        })

    def _handle_turn(self):
        data = self._read_json()
        cfg = load_config()
        if not cfg.get("apiKey"):
            raise ApiError("还没有配置 DeepSeek API Key。请打开右上角 ⚙️ → 家长设置 → AI 自由聊，填入 Key。", "config", "no_api_key", 400)
        grade = data.get("grade") if data.get("grade") in GRADES else "g4"
        voice_id = data.get("voiceId") if data.get("voiceId") in VOICES else cfg.get("voiceId", DEFAULT_VOICE)
        history = clean_history(data.get("history"))
        audio_b64 = data.get("audioBase64")
        text = str(data.get("text") or "").strip()

        if audio_b64:
            try:
                audio = base64.b64decode(str(audio_b64), validate=True)
            except Exception:
                raise ApiError("录音数据不完整，请重新录一次。", "asr", "bad_audio", 400)
            with AI_TURN_LOCK:
                transcript = call_asr(cfg, audio)
                if not transcript:
                    raise ApiError("没听清，可以再说一次，或者直接打字。", "asr", "empty_transcript", 422)
                messages = [{"role": "system", "content": system_prompt(grade)}] + history + [{"role": "user", "content": transcript}]
                reply_data, usage = call_chat(cfg, messages, max_tokens=340, json_mode=True)
                reply, reply_zh, transcript_zh = ensure_turn_translations(cfg, reply_data, transcript)
                audio_out = None
                tts_error = None
                try:
                    audio_out = call_tts(cfg, reply, voice_id)
                except ApiError as exc:
                    tts_error = exc.message
            result = {
                "ok": True,
                "source": "voice",
                "grade": grade,
                "transcript": transcript,
                "transcriptZh": transcript_zh,
                "reply": reply,
                "replyZh": reply_zh,
                "audioBase64": base64.b64encode(audio_out).decode("ascii") if audio_out else None,
                "audioMime": "audio/wav",
                "voiceId": voice_id,
                "ttsError": tts_error,
                "usage": usage,
            }
            self._send_json(result)
            return

        if text:
            if len(text) > MAX_TEXT_CHARS:
                raise ApiError("这段文字太长了，说得短一点吧。", "chat", "text_too_long", 400)
            with AI_TURN_LOCK:
                messages = [{"role": "system", "content": system_prompt(grade)}] + history + [{"role": "user", "content": text}]
                reply_data, usage = call_chat(cfg, messages, max_tokens=340, json_mode=True)
                reply, reply_zh, transcript_zh = ensure_turn_translations(cfg, reply_data, text)
                audio_out = None
                tts_error = None
                try:
                    audio_out = call_tts(cfg, reply, voice_id)
                except ApiError as exc:
                    tts_error = exc.message
            result = {
                "ok": True,
                "source": "text",
                "grade": grade,
                "transcript": text,
                "transcriptZh": transcript_zh,
                "reply": reply,
                "replyZh": reply_zh,
                "audioBase64": base64.b64encode(audio_out).decode("ascii") if audio_out else None,
                "audioMime": "audio/wav",
                "voiceId": voice_id,
                "ttsError": tts_error,
                "usage": usage,
            }
            self._send_json(result)
            return

        raise ApiError("没有收到语音或文字内容。", "request", "empty_input", 400)


def main():
    os.chdir(APP_DIR)
    socketserver.TCPServer.allow_reuse_address = True
    with http.server.ThreadingHTTPServer((HOST, PORT), Handler) as httpd:
        print("小橘英语角已启动：http://localhost:%d/" % PORT, flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
