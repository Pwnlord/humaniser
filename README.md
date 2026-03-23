# Text Humanizer Bot Setup Guide

## 1. Get Your Telegram Bot Token
1.  Open Telegram and search for **@BotFather**.
2.  Click **Start** (or type `/start`).
3.  Send the command `/newbot`.
4.  **Name**: Give your bot a display name (e.g., "My Text Humanizer").
5.  **Username**: Choose a unique username ending in `bot` (e.g., `MyHumanizer123_bot`).
6.  **Copy Token**: BotFather will send you a long string (the Access Token).
7.  **Paste**: Open the `.env` file in this folder and replace `your_telegram_bot_token_here` with this token.

## 2. Get Your OpenAI API Key
1.  Go to [platform.openai.com](https://platform.openai.com).
2.  Sign up or Log in.
3.  Go to **API Keys** and create a new secret key.
4.  **Paste**: Open the `.env` file and replace `your_openai_api_key_here` with this key.

## 3. Run the Bot
1.  Open a terminal in this folder.
2.  Install dependencies:
    ```bash
    pip install -r backend/requirements.txt
    ```
3.  Start the bot:
    ```bash
    cd backend
    python bot.py
    ```
    OR
    ```bash
    python -m backend.bot
    ```
