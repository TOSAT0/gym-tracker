import { preference } from './preferences'

let audio: AudioContext | undefined

/** Il browser permette i suoni solo dopo un tocco: va chiamata mentre se ne gestisce uno. */
export function unlockSound() {
  audio ??= new AudioContext()
  if (audio.state !== 'running') audio.resume().catch(() => {})
}

const BEEPS = [0, 0.25, 0.5]

export function playSound() {
  if (!audio) return
  for (const delay of BEEPS) {
    const start = audio.currentTime + delay
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = 880
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.8, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.18)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 0.2)
  }
}

export const vibrate = () => navigator.vibrate?.([300, 150, 300])

/** Avvisa che un tempo è finito, secondo le impostazioni. */
export function signal() {
  if (preference('sound')) playSound()
  if (preference('vibration')) vibrate()
}
