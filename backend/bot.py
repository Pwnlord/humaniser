import os
import logging
from telegram import Update
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, filters, ConversationHandler
from dotenv import load_dotenv
from processor import process_document

# Load environment variables
load_dotenv()

TELEGRAM_TOKEN = os.getenv("TELEGRAM_TOKEN")

# States for ConversationHandler
UPLOAD_DOC, GET_PROJECT_TYPE = range(2)

# Logging setup
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Greets the user and starts the upload process."""
    await update.message.reply_text(
        "👋 **Welcome to the Text Humanizer Bot!**\n\n"
        "I'm here to help you polish your academic writing for your Final Year Project. "
        "I turn AI-generated or rough text into natural, academic, yet human-sounding content.\n\n"
        "🚀 **How to use:**\n"
        "Please upload your `.pdf`, `.docx`, or `.txt` file to begin.",
        parse_mode='Markdown'
    )
    return UPLOAD_DOC

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Provides detailed help to the user."""
    await update.message.reply_text(
        "📝 **How to Use the Text Humanizer Bot**\n\n"
        "1. **Upload your document**: Send me a `.pdf`, `.docx`, or `.txt` file.\n"
        "2. **Enter Project Type**: Tell me your course of study or project type (e.g., Computer Science, Law, History).\n"
        "3. **Processing**: I'll humanize your text and send it back as a `.docx` file.\n\n"
        "If you encounter any issues, use /cancel to restart or contact the developer.",
        parse_mode='Markdown'
    )

async def cancel(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Cancels and ends the conversation."""
    await update.message.reply_text(
        "Operation cancelled. Use /start to begin again.",
        parse_mode='Markdown'
    )
    return ConversationHandler.END

async def handle_document(update: Update, context: ContextTypes.DEFAULT_TYPE):
    file = update.message.document
    file_name = file.file_name
    mime_type = file.mime_type
    
    # Basic validation
    if not (file_name.lower().endswith('.pdf') or file_name.lower().endswith('.docx') or file_name.lower().endswith('.txt')):
        await update.message.reply_text("❌ Please upload a PDF, DOCX, or TXT file.")
        return UPLOAD_DOC

    # Store file info in user_data
    context.user_data['file_id'] = file.file_id
    context.user_data['file_name'] = file_name
    context.user_data['mime_type'] = mime_type

    await update.message.reply_text(
        "✅ Document received!\n\n"
        "Now, please tell me your **Project Type** or **Course of Study**.\n"
        "(e.g., *Computer Science project*, *History thesis*, *Business report*)",
        parse_mode='Markdown'
    )
    return GET_PROJECT_TYPE

async def handle_project_type(update: Update, context: ContextTypes.DEFAULT_TYPE):
    project_type = update.message.text
    file_id = context.user_data.get('file_id')
    file_name = context.user_data.get('file_name')
    mime_type = context.user_data.get('mime_type')

    if not file_id:
        await update.message.reply_text("❌ Session expired. Please upload your document again using /start.")
        return ConversationHandler.END

    status_message = await update.message.reply_text(f"⏳ Downloading and processing your {project_type} document... This may take a minute.")

    # Download file
    new_file = await context.bot.get_file(file_id)
    input_path = f"temp_{file_name}"
    output_path = f"Humanized_{os.path.splitext(file_name)[0]}.docx"
    
    await new_file.download_to_drive(input_path)

    # Process
    try:
        import asyncio
        import time
        import logging
        loop = asyncio.get_running_loop()
        
        last_update = [0.0]
        def sync_progress_callback(update_text):
            logging.info(f"Progress: {update_text}")
            
            # Enforce 1-second minimum delay between UI updates to prevent Telegram spam rate-limits
            now = time.time()
            if now - last_update[0] < 1.0:
                time.sleep(1.0 - (now - last_update[0]))
            last_update[0] = time.time()

            async def update_msg():
                try:
                    await status_message.edit_text(f"⏳ {update_text}")
                except Exception as e:
                    pass
            asyncio.run_coroutine_threadsafe(update_msg(), loop)

        success, message = await asyncio.to_thread(
            process_document, input_path, output_path, mime_type, project_type, sync_progress_callback
        )
        
        if success:
            await status_message.edit_text("✅ Humanization complete! Sending your document...")
            with open(output_path, 'rb') as doc:
                await update.message.reply_document(document=doc)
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
            
    return ConversationHandler.END

async def post_init(application):
    """Registers commands with Telegram when the bot starts."""
    from telegram import BotCommand
    commands = [
        BotCommand("start", "Start the humanizer process"),
        BotCommand("help", "Instructions on how to use me"),
        BotCommand("cancel", "Cancel current operation")
    ]
    await application.bot.set_my_commands(commands)

if __name__ == '__main__':
    if not TELEGRAM_TOKEN or TELEGRAM_TOKEN == "your_telegram_bot_token_here":
        print("ERROR: Please set your TELEGRAM_TOKEN in the .env file.")
    else:
        application = ApplicationBuilder().token(TELEGRAM_TOKEN).post_init(post_init).build()
        
        conv_handler = ConversationHandler(
            entry_points=[CommandHandler('start', start), MessageHandler(filters.Document.ALL, handle_document)],
            states={
                UPLOAD_DOC: [MessageHandler(filters.Document.ALL, handle_document)],
                GET_PROJECT_TYPE: [MessageHandler(filters.TEXT & ~filters.COMMAND, handle_project_type)]
            },
            fallbacks=[CommandHandler('cancel', cancel)]
        )

        application.add_handler(conv_handler)
        application.add_handler(CommandHandler('help', help_command))
        
        print("Bot is starting with new single-prompt logic...")
        application.run_polling()

