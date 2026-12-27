# Mosslight music notes

**Orchard at Dawn** uses the project's original `orchard.mp3` for the opening 50 seconds. The available source is the 84-second recording. No session file or written score was present. The working transcription uses a G tonal centre, a Mixolydian scale with F natural, A near 440 Hz and a 72 BPM pulse. These are estimates from the recording's pitches and attack spacing.

The solo arrangement in [music.js](../src/music.js) lasts 126 bars in 4/4. Piano alternates its middle passages on successive plays. Mix has a separate cadence into the current season and then Lantern Waltz.

**Lantern Run** has a separate original score. Felt piano, flute, string, pluck, bass, brush and drum voices are generated at their playing pitches and cached in mono at 16 kHz. Only the intervals between notes follow speed. The cap cycle has three 32-bar variations and an eight-bar rest for the ensemble. Warnings lower the score by 4 dB for 250 ms.

At each bar boundary the runner score samples the current landscape, upcoming turns and chain tier. A hit briefly lowers the accompaniment. A new best gets a short resolution that cancels on retry. Valley piano rotates its accompaniment and quiet passages, with a lighter bass at night. Leaving Lantern Run restores the valley playback position.

The desktop, touch and offline builds share the [recording order](../src/soundFiles.js). The new voices are code, so the recording indices are unchanged.
