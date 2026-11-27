"""
Configurable Text-to-Speech (TTS) Architecture for FRIDAY (Stage 11).

Provides an abstract BaseTTSProvider and implementations:
- BrowserSpeechSynthesisConfig: metadata & config for natural male/female voice selection
  Default: Original natural male AI assistant voice (e.g., Guy Neural, David, Mark, George, Google UK English Male)
- ElevenLabsProvider: Neural voice provider adapter (ready for custom male/female voice ID)
- Dynamic voice configuration options so users can switch between male and female voices at runtime.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional
import httpx

from app.config import (
    TTS_DEFAULT_GENDER,
    TTS_DEFAULT_VOICE_ID,
    TTS_DEFAULT_VOICE_NAME,
    TTS_ELEVENLABS_API_KEY,
    TTS_PROVIDER,
    TTS_SPEAKING_RATE,
)


class BaseTTSProvider(ABC):
    """Abstract base class for speech synthesis providers."""

    def __init__(self, provider_name: str, voice_id: str, voice_name: str, gender: str = "male"):
        self.provider_name = provider_name
        self.voice_id = voice_id
        self.voice_name = voice_name
        self.gender = gender

    @abstractmethod
    def get_voice_info(self) -> Dict[str, Any]:
        """Returns details about the configured voice."""
        pass

    @abstractmethod
    async def synthesize(self, text: str) -> Optional[bytes]:
        """Synthesizes text into audio bytes or None if client-side playback is used."""
        pass


class BrowserSpeechSynthesisConfig(BaseTTSProvider):
    """Configures high-quality client-side speech synthesis targeting FRIDAY's natural male assistant voice."""

    def __init__(
        self,
        preferred_voice_name: Optional[str] = None,
        voice_id: Optional[str] = None,
        gender: Optional[str] = None,
        speaking_rate: Optional[float] = None,
    ):
        v_gender = gender or TTS_DEFAULT_GENDER or "male"
        if v_gender == TTS_DEFAULT_GENDER:
            v_name = preferred_voice_name or TTS_DEFAULT_VOICE_NAME or "FRIDAY Natural Male (Guy / David / George)"
            v_id = voice_id or TTS_DEFAULT_VOICE_ID or "male-neural-en"
        else:
            v_name = preferred_voice_name or (
                "FRIDAY Natural Female (Aria / Samantha)" if v_gender == "female" else "FRIDAY Natural Male (Guy / David / George)"
            )
            v_id = voice_id or ("female-neural-en" if v_gender == "female" else "male-neural-en")

        super().__init__(provider_name="browser_speech_synthesis", voice_id=v_id, voice_name=v_name, gender=v_gender)
        self.speaking_rate = speaking_rate or TTS_SPEAKING_RATE or 1.0

        # Prioritized male natural voices across major OS platforms:
        # Windows: "Microsoft Guy Online (Natural)", "Microsoft David", "Microsoft George", "Microsoft Mark"
        # macOS / iOS: "Daniel", "Alex", "Fred", "Arthur"
        # Chrome / Android: "Google US English Male", "Google UK English Male"
        self.recommended_male_voices = [
            "Microsoft Guy Online (Natural) - English (United States)",
            "Microsoft David - English (United States)",
            "Microsoft George - English (United Kingdom)",
            "Microsoft Mark - English (United States)",
            "Google UK English Male",
            "Daniel (Enhanced)",
            "Daniel",
            "Alex",
            "Google US English",
            "en-US-Standard-B",
            "en-US-Standard-D",
        ]

        self.recommended_female_voices = [
            "Microsoft Aria Online (Natural) - English (United States)",
            "Microsoft Jenny Online (Natural) - English (United States)",
            "Google US English Female",
            "Samantha (Enhanced)",
            "Samantha",
            "Ava (Premium)",
            "Microsoft Zira - English (United States)",
        ]

    def get_voice_info(self) -> Dict[str, Any]:
        recommended = self.recommended_male_voices if self.gender == "male" else self.recommended_female_voices
        return {
            "provider": self.provider_name,
            "voice_id": self.voice_id,
            "voice_name": self.voice_name,
            "gender": self.gender,
            "language": "en-US",
            "speaking_rate": self.speaking_rate,
            "is_neural_ready": True,
            "recommended_voices": recommended,
            "all_options": {
                "male": self.recommended_male_voices,
                "female": self.recommended_female_voices,
            },
            "playback_mode": "client_speech_synthesis_with_neural_selection",
        }

    async def synthesize(self, text: str) -> Optional[bytes]:
        return None


class ElevenLabsProvider(BaseTTSProvider):
    """High-fidelity neural TTS using ElevenLabs (when API key is provided)."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        voice_id: Optional[str] = None,
        gender: Optional[str] = None,
    ):
        key = api_key or TTS_ELEVENLABS_API_KEY
        v_gender = gender or TTS_DEFAULT_GENDER or "male"
        # Adam (pNInz6obpgDQGcFmaJgB) for male, Rachel (21m00Tcm4TlvDq8ikWAM) for female
        default_id = "pNInz6obpgDQGcFmaJgB" if v_gender == "male" else "21m00Tcm4TlvDq8ikWAM"
        v_id = voice_id or TTS_DEFAULT_VOICE_ID or default_id
        name = "FRIDAY Neural Male (Adam)" if v_gender == "male" else "FRIDAY Neural Female (Rachel)"
        super().__init__(provider_name="elevenlabs", voice_id=v_id, voice_name=name, gender=v_gender)
        self.api_key = key

    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 5)

    def get_voice_info(self) -> Dict[str, Any]:
        return {
            "provider": self.provider_name,
            "voice_id": self.voice_id,
            "voice_name": self.voice_name,
            "gender": self.gender,
            "language": "en-US",
            "is_configured": self.is_configured(),
            "playback_mode": "server_audio_stream",
        }

    async def synthesize(self, text: str) -> Optional[bytes]:
        if not self.is_configured():
            return None

        url = f"https://api.elevenlabs.io/v1/text-to-speech/{self.voice_id}"
        headers = {
            "Accept": "audio/mpeg",
            "Content-Type": "application/json",
            "xi-api-key": self.api_key,
        }
        payload = {
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.5,
                "similarity_boost": 0.75,
            }
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code == 200:
                return resp.content
            return None


def get_tts_provider(gender_override: Optional[str] = None) -> BaseTTSProvider:
    """Factory returns configured TTS provider based on environment variables or override."""
    provider_type = TTS_PROVIDER.lower() if TTS_PROVIDER else "browser"
    if provider_type == "elevenlabs" and TTS_ELEVENLABS_API_KEY:
        return ElevenLabsProvider(gender=gender_override)
    return BrowserSpeechSynthesisConfig(gender=gender_override)
