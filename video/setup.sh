#!/bin/bash
# Gets everything the video maker needs into $WORK (about 16 GB, 3 minutes). Can be run again; it skips what is there.
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; WORK="${WORK:-/tmp/story-video}"; mkdir -p "$WORK"; cd "$WORK"; HF=https://huggingface.co
get() { # repo revision folder file
  mkdir -p "models/$3"; [ -f "models/$3/$4" ] || { curl -fsSL --retry 5 -C - -o "models/$3/$4.part" "$HF/$1/resolve/$2/$4" && mv "models/$3/$4.part" "models/$3/$4"; }; }
[ -f py/ok ] || { python3 -m venv py && py/bin/pip install -q --disable-pip-version-check torch==2.16.0 torchaudio==2.11.1 "transformers==5.27.1" soundfile "scipy>=1.15" "sherpa-onnx>=2.0" numpy && touch py/ok; } &
P="$!"
for f in config.json tokenizer.json tokenizer_config.json chat_template.jinja model.safetensors; do get bosonai/higgs-tts-3-4b 239f63fb7b02b1aa085f98d9efae5e35cc5523e8 official $f & P="$P $!"; done
for f in config.json configuration_higgs_multimodal_qwen3.py modeling_higgs_multimodal_qwen3.py; do get multimodalart/higgs-audio-v3-tts-4b-transformers 30f01593ee6a12efa586c92455afe4b76e45095d port $f & P="$P $!"; done
for f in config.json preprocessor_config.json model.safetensors; do get bosonai/higgs-audio-v2-tokenizer 815a03f1b57dcb5ae918db415f22cd0c8a6f0f54 codec $f & P="$P $!"; done
for f in config.json model.safetensors vocab.json tokenizer_config.json special_tokens_map.json; do get facebook/wav2vec2-base-960h 22aad52d435eb6dbaf354bdad9b0da84ce7d6156 align $f & P="$P $!"; done
for f in base.en-encoder.int8.onnx base.en-decoder.int8.onnx base.en-tokens.txt; do get csukuangfj/sherpa-onnx-whisper-base.en 59eea950fc76df2453efb57e6c0fd334548e8ffe ears $f & P="$P $!"; done
for p in $P; do wait $p; done
# The voice model: the official weights with a small, read and pinned adapter so that it runs without a graphics card
mkdir -p models/voice; cp models/port/* models/voice/; for f in tokenizer.json tokenizer_config.json chat_template.jinja model.safetensors; do ln -sf ../official/$f models/voice/$f; done
echo "052000d1db58f1cb045220e20a4fc2a1bcc5a12c804f045d99783bdea2726d7f  models/voice/configuration_higgs_multimodal_qwen3.py
5eab2e3f17a865ef0ebc8c13fcb71d8ee1707af8b0e31f7cc91bfecdd49c5666  models/voice/modeling_higgs_multimodal_qwen3.py" | sha256sum -c --quiet
sed -i "s#bosonai/higgs-audio-v2-tokenizer#$WORK/models/codec#" models/voice/config.json
echo "ready in $WORK"
