let analyser;
let dataArray;
let audioContext;

export async function setupSource(sourceType, songPath) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 512;

  dataArray = new Uint8Array(analyser.frequencyBinCount);

  let source;
  if (sourceType === "mic") {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    source = audioContext.createMediaStreamSource(stream);
  } else {
    const audioObj = new Audio(songPath);
    audioObj.crossOrigin = "anonymous";
    source = audioContext.createMediaElementSource(audioObj);
    audioObj.play();
  }

  source.connect(analyser);

  if (sourceType !== "mic") {
    analyser.connect(audioContext.destination);
  }

  return { audioContext };
}

export function getFrequencyData() {
  if (!analyser) return null;
  analyser.getByteFrequencyData(dataArray);
  return dataArray;
}

export function getFFTAsFloat() {
  if (!dataArray) return new Float32Array(256);
  const floatArray = new Float32Array(dataArray.length);
  for (let i = 0; i < dataArray.length; i++) {
    floatArray[i] = dataArray[i] / 255.0;
  }
  return floatArray;
}
