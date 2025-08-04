
// A set of functions to perform client-side audio processing.

/**
 * Encodes an AudioBuffer into a WAV format Blob.
 * This is necessary because the Web Audio API can decode and manipulate audio,
 * but does not provide a built-in encoder.
 * @param audioBuffer The AudioBuffer to encode.
 * @returns A Blob containing the audio in WAV format.
 */
function encodeWav(audioBuffer: AudioBuffer): Blob {
  const numberOfChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const format = 1; // 1 for PCM
  const bitDepth = 16;
  
  const interleaved = new Int16Array(audioBuffer.length * numberOfChannels);
  const dataView = new DataView(interleaved.buffer);
  const channels = Array.from({ length: numberOfChannels }, (_, i) => audioBuffer.getChannelData(i));

  let offset = 0;
  for (let i = 0; i < audioBuffer.length; i++) {
    for (let ch = 0; ch < numberOfChannels; ch++) {
      let sample = Math.max(-1, Math.min(1, channels[ch][i]));
      sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      dataView.setInt16(offset, sample, true);
      offset += 2;
    }
  }
  
  const buffer = new ArrayBuffer(44 + interleaved.byteLength);
  const view = new DataView(buffer);
  
  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + interleaved.byteLength, true);
  writeString(view, 8, 'WAVE');
  
  // FMT sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numberOfChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numberOfChannels * (bitDepth / 8), true);
  view.setUint16(32, numberOfChannels * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  
  // Data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, interleaved.byteLength, true);
  
  // Write the PCM data
  new Int16Array(buffer, 44).set(interleaved);

  return new Blob([view], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}


/**
 * Trims an audio blob to a specified start and end time.
 * @param blob The original audio blob.
 * @param startTime The start time of the trim in seconds.
 * @param endTime The end time of the trim in seconds.
 * @returns A new, trimmed audio blob in WAV format.
 */
export async function trimAudioBlob(blob: Blob, startTime: number, endTime: number): Promise<Blob> {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const originalBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const startOffset = Math.floor(startTime * originalBuffer.sampleRate);
    const endOffset = Math.floor(endTime * originalBuffer.sampleRate);
    const frameCount = endOffset - startOffset;

    if (frameCount <= 0) {
        throw new Error("Invalid trim range. End time must be after start time.");
    }
    
    const newBuffer = audioContext.createBuffer(
        originalBuffer.numberOfChannels,
        frameCount,
        originalBuffer.sampleRate
    );

    for (let i = 0; i < originalBuffer.numberOfChannels; i++) {
        const channelData = originalBuffer.getChannelData(i);
        const newChannelData = newBuffer.getChannelData(i);
        // Copy the segment from the original buffer to the new one
        newChannelData.set(channelData.subarray(startOffset, endOffset));
    }

    // Re-encode the trimmed buffer back to a WAV blob
    const wavBlob = encodeWav(newBuffer);
    return wavBlob;
}
