FROM runpod/pytorch:2.6.0-py3.11-cuda12.8.1-devel-ubuntu22.04
WORKDIR /app
RUN pip install --no-cache-dir \
    transformers==4.51.0 \
    peft==0.14.0 \
    accelerate==0.34.0 \
    huggingface_hub \
    python-docx \
    runpod
COPY preprocessor.py .
COPY runpod_handler_qwen3.py .
COPY docx_handler.py .
CMD ["python", "-u", "runpod_handler_qwen3.py"]