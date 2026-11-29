import os
import httpx
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()

_CACHED_GROQ_MODEL: str | None = None


def resolve_best_groq_model(api_key: str) -> str:
    global _CACHED_GROQ_MODEL
    if _CACHED_GROQ_MODEL:
        return _CACHED_GROQ_MODEL

    env_override = os.getenv("GROQ_MODEL", "").strip()
    if env_override:
        _CACHED_GROQ_MODEL = env_override
        return env_override

    try:
        resp = httpx.get(
            "https://api.groq.com/openai/v1/models",
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=10.0,
        )
        resp.raise_for_status()
        models = [m["id"] for m in resp.json().get("data", []) if m.get("id")]

        excluded_keywords = ("whisper", "guard", "tts", "embed", "safeguard")
        chat_models = [
            m for m in models if not any(bad in m.lower() for bad in excluded_keywords)
        ]

        preferred_patterns = [
            "llama-3.1-8b-instant",
            "llama-3.3",
            "llama-4",
            "llama-3.1-70b",
            "qwen",
            "llama",
        ]
        for pattern in preferred_patterns:
            for m in chat_models:
                if pattern in m.lower():
                    _CACHED_GROQ_MODEL = m
                    print(f"[LLM Factory] Auto-selected active Groq model: {m}")
                    return m

        if chat_models:
            _CACHED_GROQ_MODEL = chat_models[0]
            return chat_models[0]
    except Exception as e:
        print(f"[LLM Factory] Model discovery warning: {e}")

    return "llama-3.1-8b-instant"


def get_llm(temperature: float = 0.2):
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if groq_key and not groq_key.startswith("gsk_apni"):
        active_model = resolve_best_groq_model(groq_key)
        return ChatGroq(
            model=active_model,
            api_key=groq_key,
            temperature=temperature,
            max_tokens=950,
        )
    if gemini_key and not gemini_key.startswith("apni_"):
        return ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=gemini_key,
            temperature=temperature,
            max_output_tokens=2048,
        )
    raise ValueError("No valid GROQ_API_KEY or GEMINI_API_KEY found in backend/.env")