let audioContext: AudioContext | null = null;

export function createAudioContext(): AudioContext {
  if (audioContext && audioContext.state !== 'closed') {
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }
  audioContext = new AudioContext();
  return audioContext;
}

export async function playAudioBuffer(
  audioData: ArrayBuffer,
  sampleRate = 24000
): Promise<void> {
  const ctx = createAudioContext();

  // Try decoding as encoded audio first (mp3/opus/wav with header)
  try {
    const decoded = await ctx.decodeAudioData(audioData.slice(0));
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    source.start();
    return new Promise((resolve) => {
      source.onended = () => resolve();
    });
  } catch {
    // Fall back to raw PCM 16-bit LE
  }

  const int16 = new Int16Array(audioData);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }

  const buffer = ctx.createBuffer(1, float32.length, sampleRate);
  buffer.copyToChannel(float32, 0);

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();

  return new Promise((resolve) => {
    source.onended = () => resolve();
  });
}

export function createMediaRecorder(
  stream: MediaStream,
  onDataAvailable: (data: Blob) => void,
  timeslice = 250
): MediaRecorder {
  // Prefer opus codec for smaller payloads
  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : '';

  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) {
      onDataAvailable(e.data);
    }
  };

  recorder.start(timeslice);
  return recorder;
}

export async function getAudioPermission(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      sampleRate: 16000,
    },
  });
}

export function isAudioSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined' &&
    typeof AudioContext !== 'undefined'
  );
}
