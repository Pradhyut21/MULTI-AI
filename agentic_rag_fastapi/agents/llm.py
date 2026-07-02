import os
from dotenv import load_dotenv

load_dotenv()

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Use NVIDIA NIM as primary provider, fall back to Groq if not configured
if NVIDIA_API_KEY:
    from openai import OpenAI
    client = OpenAI(
        base_url="https://integrate.api.nvidia.com/v1",
        api_key=NVIDIA_API_KEY
    )
    MODEL = "meta/llama-3.1-70b-instruct"
    PROVIDER = "NVIDIA NIM"
elif GROQ_API_KEY:
    from groq import Groq
    client = Groq(api_key=GROQ_API_KEY)
    MODEL = "llama-3.3-70b-versatile"
    PROVIDER = "Groq"
else:
    raise ValueError("No LLM API key found. Set NVIDIA_API_KEY or GROQ_API_KEY in .env")

print(f"[LLM] Using provider: {PROVIDER} | Model: {MODEL}")


def safe_generate(prompt: str, temperature: float = 0) -> str:
    """
    Generate a response from the configured LLM provider.
    Primary: NVIDIA NIM (meta/llama-3.1-70b-instruct)
    Fallback: Groq (llama-3.3-70b-versatile)
    """
    if PROVIDER == "NVIDIA NIM":
        response = client.chat.completions.create(
            model=MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
            max_tokens=1024,
        )
    else:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
        )

    return response.choices[0].message.content.strip()
