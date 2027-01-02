# Deeper text, waiting for the voice

The chapters here are recorded in Simran's voice, so the site keeps their old words until the new ones are recorded.
Merge after recording (or to let the phone's voice read them):

- `python3 scripts/deepen.py data/next/1-maths.txt data/lessons/1-maths.txt data/lessons/91-ssc-more.txt`
- `python3 scripts/deepen-drawn.py data/next/1-maths-percentage.json` (that chapter is in site/assets/lessons.js)
- `1-maths-voice.txt`: what the voice reads, made after that merge by `node scripts/voice-text.cjs data/voice/1-maths.txt`.
  It goes to data/voice/1-maths.txt and to studio/lesson-voice/ of the recording repository.

Then remove the merged file from here.
