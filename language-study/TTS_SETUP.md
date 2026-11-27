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
2. **Create a Gemini API key in Google AI Studio** (Free Tier works out of the box—no credit card required):
   1. Open **https://aistudio.google.com/api-keys** and sign in with your personal `@gmail.com` Google Account, then accept the Google AI Studio Terms of Service if prompted.
   2. **If you are new to Google AI Studio / Google Cloud**: AI Studio automatically creates a **Default Gemini Project** and an API key for you—simply click the **Copy** icon next to that key on the API keys page.
   3. **If you already have an existing Google Cloud account**: AI Studio may not auto-create a default project. Click **Create API key** on the API keys page (or open **Dashboard -> Projects -> Import projects**, import one of your Google Cloud projects, and then return to **API Keys -> Create API key**). *(Additional or imported Cloud projects may ask for quick project verification before enabling the free tier.)*
   4. **Security note**: Never commit or paste your API key into files inside `/home/fuzzypumpking/Learning/`—keep it strictly in the `gemini-api` keychain or your shell environment.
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

---

## Optional: Claim Your Google AI Pro Monthly API Credits

The **Free Tier** in Google AI Studio is already enough to generate dozens of Japanese story passages without setting up billing. However, because you have **Google AI Pro**, you can optionally claim monthly Google Cloud / Gemini API credits in AI Studio for higher rate limits:

1. Open **https://aistudio.google.com/** signed in with the **same `@gmail.com` Google Account** that holds your Google AI Pro plan.
2. In the left menu, click **Claim free API credits** (or the **Redeem** credits card).
3. Keep the auto-created **Default Gemini Project** and key (or choose an existing project).
4. Click **Set up billing** to link a Cloud Billing account (a **Prepay** billing account requires a \$5 minimum paid balance before promotional credits activate; Google draws from your monthly promotional credits first before touching the \$5 balance).
5. Accept the Google Developer Program Terms of Service, keep **Auto-apply future Google Developer Program credits to this billing account** checked, and click **Redeem and Continue**, then **Select key**.

Visual walkthrough: https://aistudio.google.com/learn/claim-google-ai-plan-credits-in-ai-studio
