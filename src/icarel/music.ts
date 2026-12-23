// Track 03 in xDeviruchi's 16-Bit Fantasy & Adventure. The supplied Ogg
// stores its loop markers in source samples, even on a 48 kHz device.
const sampleRate = 44_100;
const introSamples = 1_018_967;
const loopSamples = 3_284_690;
const preference = 'what-looms-below-music-muted';

export function bindMusic(button: HTMLButtonElement) {
  let muted = false;
  try { muted = localStorage.getItem(preference) === 'true'; } catch { /* Session only. */ }
  let context: AudioContext | undefined;
  let loading = false;
  let started = false;
  let failed = false;

  function updateButton() {
    button.textContent = failed ? 'Retry music' : muted ? 'Music off' : started ? 'Music on' : loading ? 'Loading…' : 'Play music';
    button.setAttribute('aria-pressed', String(!muted && started));
    button.title = failed ? 'Could not play music. Click to retry.' : 'Definitely Our Town · Marllon Silva (xDeviruchi)';
  }

  async function start() {
    if (muted || loading || started || document.hidden) return;
    loading = true;
    failed = false;
    updateButton();
    try {
      context ??= new AudioContext();
      await context.resume();
      const response = await fetch(new URL('./definitely-our-town.ogg', import.meta.url));
      if (!response.ok) throw new Error('Music download failed');
      const source = context.createBufferSource();
      source.buffer = await context.decodeAudioData(await response.arrayBuffer());
      source.loop = true;
      source.loopStart = introSamples / sampleRate;
      source.loopEnd = (introSamples + loopSamples) / sampleRate;
      const volume = context.createGain();
      volume.gain.value = .35;
      source.connect(volume).connect(context.destination);
      source.start();
      started = true;
    } catch (error) {
      failed = true;
      console.warn('Icarel music unavailable', error);
    } finally {
      loading = false;
      updateButton();
    }
  }

  // Suspend instead of rebuilding the source so toggling never replays the intro.
  function sync() {
    if (!context) return;
    const change = muted || document.hidden ? context.suspend() : context.resume();
    void change.catch(error => console.warn('Could not change music playback', error));
  }
  button.addEventListener('click', () => {
    if (started || loading || muted) muted = !muted;
    try { localStorage.setItem(preference, String(muted)); } catch { /* Session only. */ }
    updateButton();
    sync();
    if (!muted) void start();
  });
  document.addEventListener('visibilitychange', sync);
  updateButton();
  // Browsers require a user gesture to unlock audio. Do not retry failed
  // downloads on every step — leave retries to the music button.
  return () => { if (!failed) void start(); };
}
