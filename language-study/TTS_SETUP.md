# TTS Audio Setup (Gemini API TTS & Edge-TTS Fallback)

[tts_gen.py](scripts/tts_gen.py) generates per-sentence spoken audio for Language Studio passages so you get crisp, natural listening practice alongside reading.

It automatically picks the highest-priority backend available:
1. **`gemini-cli`** (Gemini 3.8 Flash TTS via `gemini-api` CLI — natural prosody, contextual kanji readings, multi-speaker voices)
2. **`gemini-http`** (Direct Gemini REST TTS when `GEMINI_API_KEY` is exported)
3. **`edge`** (Zero-key fallback using Microsoft Azure Neural voices via `edge-tts`)

---

## How to Enable Gemini API TTS (Free Tier via Google AI Studio)

1. **Install the `gemini-api` CLI** (from the Gemini API plugin):
   ```bash
   curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
   ```
2. **Create a free API key** in Google AI Studio:
   - Open https://aistudio.google.com/apikey and create an API key.
3. **Store your key once**:
   ```bash
   gemini-api configure --api-key "YOUR_API_KEY"
   # If on a headless Linux session without a keyring:
   # gemini-api configure --no-keyring --api-key "YOUR_API_KEY"
   ```
4. **Verify authentication**:
   ```bash
   gemini-api whoami
   ```
5. **Re-generate existing Japanese passages with Gemini voices** (optional — Edge-TTS audio already works out of the box):
   ```bash
   python3 language-study/scripts/tts_gen.py --lang japanese --all --backend gemini-cli --force
   ```

> [!NOTE]
> Alternatively, if you only want to set an environment variable for a terminal session, run `export GEMINI_API_KEY="YOUR_API_KEY"` and `tts_gen.py` will pick up `gemini-http` automatically.
