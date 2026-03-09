import os
import logging
from telegram import Update
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, filters
from dotenv import load_dotenv
from processor import process_document

# Load environment variables
load_dotenv()

TELEGRAM_TOKEN = os.getenv("TELEGRAM_TOKEN")

# Logging setup
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Greets the user and lists available commands."""
    await update.message.reply_text(
        "👋 **Welcome to the Text Humanizer Bot!**\n\n"
        "I'm here to help you polish your academic writing for your Final Year Project. "
        "I turn AI-generated or rough text into natural, academic, yet human-sounding content.\n\n"
        "📖 **Available Commands:**\n"
        "/start - Start the bot and see this greeting\n"
        "/help - Get detailed instructions on how to use me\n\n"
        "🚀 **How to use:**\n"
        "Just drag and drop your `.pdf`, `.docx`, or `.txt` file here, and I'll handle the rest!",
        parse_mode='Markdown'
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Provides detailed help to the user."""
    await update.message.reply_text(
        "📝 **How to Use the Text Humanizer Bot**\n\n"
        "1. **Upload your document**: Send me a `.pdf`, `.docx`, or `.txt` file.\n"
        "2. **Processing**: I will extract the text, humanize it using a dedicated Nigerian academic style, and format it back into a `.docx` file.\n"
        "3. **Download**: I'll send you back the humanized version! \n\n"
        "💡 **Tips:**\n"
        "• Make sure your file is not password-protected.\n"
        "• For the best results, ensure the input text is clear.\n\n"
        "If you encounter any issues, feel free to try again or contact the developer.",
        parse_mode='Markdown'
    )

async def post_init(application):
    """Registers commands with Telegram when the bot starts."""
    from telegram import BotCommand
    commands = [
        BotCommand("start", "Start the bot and see the greeting"),
        BotCommand("help", "Get detailed instructions on how to use me")
    ]
    await application.bot.set_my_commands(commands)

async def handle_document(update: Update, context: ContextTypes.DEFAULT_TYPE):
    file = update.message.document
    file_name = file.file_name
    mime_type = file.mime_type
    
    # Basic validation
    if not (file_name.endswith('.pdf') or file_name.endswith('.docx') or file_name.endswith('.txt')):
        await update.message.reply_text("❌ Please upload a PDF, DOCX, or TXT file.")
        return

    status_message = await update.message.reply_text("📥 Downloading and processing your file... This may take a minute.")

    # Download file
    new_file = await file.get_file()
    input_path = f"temp_{file_name}"
    output_path = f"Humanized_{os.path.splitext(file_name)[0]}.docx"
    
    await new_file.download_to_drive(input_path)

    # Process
    try:
        async def progress_callback(update_text):
            await status_message.edit_text(f"⏳ {update_text}")

        # Since processor.py is synchronous, we'll need to handle the callback carefully.
        # However, for simplicity in this script, we can pass a wrapper.
        # To make it work with the sync process_document, we'll use a sync wrapper that calls async edit_text
        import asyncio
        loop = asyncio.get_event_loop()
        
        def sync_progress_callback(update_text):
            # Use try-except to avoid issues if the message can't be edited (e.g. same content)
            try:
                loop.create_task(status_message.edit_text(f"⏳ {update_text}"))
            except Exception as e:
                logging.error(f"Error updating progress: {e}")

        success, message = process_document(input_path, output_path, mime_type, progress_callback=sync_progress_callback)
        
        if success:
            await status_message.edit_text("✅ Humanization complete! Sending your document...")
            await update.message.reply_document(document=open(output_path, 'rb'))
        else:
            await status_message.edit_text(f"⚠️ Error: {message}")
            
    except Exception as e:
        await status_message.edit_text(f"❌ An error occurred: {str(e)}")
        logging.error(e)
        
    finally:
        # Cleanup
        if os.path.exists(input_path):
            os.remove(input_path)
        if os.path.exists(output_path):
            os.remove(output_path)

if __name__ == '__main__':
    if not TELEGRAM_TOKEN or TELEGRAM_TOKEN == "your_telegram_bot_token_here":
        print("ERROR: Please set your TELEGRAM_TOKEN in the .env file.")
    else:
        application = ApplicationBuilder().token(TELEGRAM_TOKEN).post_init(post_init).build()
        
        # Setup handlers
        application.add_handler(CommandHandler('start', start))
        application.add_handler(CommandHandler('help', help_command))
        application.add_handler(MessageHandler(filters.Document.ALL, handle_document))
        
        print("Bot is starting and registering commands...")
        application.run_polling()
