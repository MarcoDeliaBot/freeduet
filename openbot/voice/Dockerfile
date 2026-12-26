# voice: a local text-to-speech service for Sofia (docs/M1_PLAN.md D410, docs/design/voice.md S5).
# Build context is openbot/, like the other images:
#   docker build -f voice/Dockerfile openbot
#
# OmniVoice (code Apache-2.0) on the CPU, with torch 2.13.0 and torchaudio 2.11.1 CPU wheels. No model is baked
# in: the weights are CC-BY-NC and the audio tokenizer has its own licence, so FreeDuet never ships them.
# service.py downloads them into the /data volume only after the person confirmed the licence in the app,
# at a pinned Hugging Face revision, and refuses a file whose SHA-256 is not the one in models.json.
# HF_HUB_OFFLINE=1: the model is loaded from that folder and the library may fetch nothing else.

FROM python:3.11.11-slim

# libsndfile and ffmpeg are what the audio libraries read a WAV with.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg libsndfile1 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY voice/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r /app/requirements.txt

COPY voice/models.json voice/registry.py voice/fetch.py voice/licence.py voice/engine.py voice/service.py voice/server.py /app/

# Not root. /data is created here, owned by that user, so the named volume mounted on it starts with the same owner.
# The name is freeduet-voice, not voice: Debian, under python:*-slim, already has a system group called voice (gid 22),
# so `groupadd voice` stopped the build (seen on the maintainer's computer on 21 December 2026).
RUN groupadd --system --gid 10003 freeduet-voice \
  && useradd --system --uid 10003 --gid freeduet-voice --no-create-home freeduet-voice \
  && mkdir -p /data \
  && chown freeduet-voice:freeduet-voice /data

USER freeduet-voice
ENV VOICE_DATA_DIR=/data \
    HF_HUB_OFFLINE=1 \
    HOME=/tmp \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
VOLUME ["/data"]
EXPOSE 4250
ENTRYPOINT ["python3", "/app/server.py"]
