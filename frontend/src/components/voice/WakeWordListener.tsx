'use client';

import { useEffect, useRef } from 'react';

interface WakeWordListenerProps {
  enabled: boolean;
  onWakeWord: () => void;
}

/**
 * WakeWordListener — background wake word detection component.
 *
 * Currently implements a push-to-talk fallback (VoiceOrb click triggers onWakeWord).
 * Porcupine Web SDK integration placeholder is included below.
 *
 * To enable Porcupine wake word detection:
 * 1. npm install @picovoice/porcupine-web
 * 2. Obtain an access key from https://console.picovoice.ai/
 * 3. Uncomment the Porcupine initialization code below
 * 4. Set NEXT_PUBLIC_PICOVOICE_ACCESS_KEY in your .env.local
 */
export function WakeWordListener({ enabled, onWakeWord }: WakeWordListenerProps) {
  const isListeningRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      isListeningRef.current = false;
      return;
    }

    isListeningRef.current = true;

    // ---- Porcupine Wake Word Integration (placeholder) ----
    //
    // import { PorcupineWorker } from '@picovoice/porcupine-web';
    //
    // const accessKey = process.env.NEXT_PUBLIC_PICOVOICE_ACCESS_KEY || '';
    //
    // async function initPorcupine() {
    //   const porcupine = await PorcupineWorker.create(
    //     accessKey,
    //     [{ builtin: 'Hey Google', sensitivity: 0.5 }], // Replace with custom wake word
    //     (detection) => {
    //       if (detection.index >= 0 && isListeningRef.current) {
    //         onWakeWord();
    //       }
    //     }
    //   );
    //
    //   const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    //   const audioContext = new AudioContext({ sampleRate: porcupine.sampleRate });
    //   const source = audioContext.createMediaStreamSource(stream);
    //   const processor = audioContext.createScriptProcessor(
    //     porcupine.frameLength, 1, 1
    //   );
    //
    //   source.connect(processor);
    //   processor.connect(audioContext.destination);
    //
    //   processor.onaudioprocess = (event) => {
    //     const inputData = event.inputBuffer.getChannelData(0);
    //     const int16 = new Int16Array(inputData.length);
    //     for (let i = 0; i < inputData.length; i++) {
    //       int16[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768));
    //     }
    //     porcupine.process(int16);
    //   };
    //
    //   return { porcupine, stream, audioContext };
    // }
    //
    // let cleanup: (() => void) | null = null;
    // initPorcupine().then((resources) => {
    //   cleanup = () => {
    //     resources.porcupine.release();
    //     resources.stream.getTracks().forEach(t => t.stop());
    //     resources.audioContext.close();
    //   };
    // });
    //
    // return () => {
    //   isListeningRef.current = false;
    //   cleanup?.();
    // };
    // ---- End Porcupine placeholder ----

    // Push-to-talk fallback: wake word detection is handled by VoiceOrb click.
    // This component is a no-op in push-to-talk mode.

    return () => {
      isListeningRef.current = false;
    };
  }, [enabled, onWakeWord]);

  // No visible UI — wake word indicator is shown on VoiceOrb itself
  return null;
}
