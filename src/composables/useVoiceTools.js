import { ref, onBeforeUnmount } from 'vue'
import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { uid } from '../utils/markdownParser'

export function useVoiceTools(onTranscript, onClip) {
  const mode = ref('idle'),
    error = ref('')
  let web,
    recorder,
    stream,
    interim = '',
    handles = [],
    disposed = false,
    timer,
    settling,
    monitor,
    native = false
  const isAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  function commit() {
    if (interim.trim()) onTranscript(interim.trim(), true)
    interim = ''
  }
  async function finishDictation() {
    clearInterval(monitor)
    clearTimeout(settling)
    clearTimeout(timer)
    settling = null
    commit()
    await Promise.all(handles.splice(0).map((h) => h.remove()))
    native = false
    web = null
    mode.value = 'idle'
  }
  async function dictate() {
    if (mode.value !== 'idle') return
    mode.value = 'starting'
    error.value = ''
    try {
      if (isAndroid) {
        if (!(await SpeechRecognition.available()).available)
          throw Error(
            'El dispositivo no tiene un servicio de dictado disponible.',
          )
        if (
          (await SpeechRecognition.requestPermissions()).speechRecognition !==
          'granted'
        )
          throw Error('Activa el permiso de micrófono para dictar.')
        if (disposed) return
        native = true
        handles.push(
          await SpeechRecognition.addListener(
            'partialResults',
            ({ matches }) => {
              if (disposed) return
              interim = matches?.[0] || interim
              onTranscript(interim, false)
            },
          ),
        )
        handles.push(
          await SpeechRecognition.addListener(
            'listeningState',
            ({ status }) => {
              if (status === 'stopped') {
                clearTimeout(settling)
                settling = setTimeout(finishDictation, 900)
              }
            },
          ),
        )
        if (disposed) return finishDictation()
        mode.value = 'dictating'
        timer = setTimeout(stop, 120000)
        await SpeechRecognition.start({
          language: 'es-CO',
          partialResults: true,
          popup: false,
          maxResults: 1,
        })
        if (disposed) return
        // On Android the plugin may end a session without a listeningState error event.
        monitor = setInterval(async () => {
          if (!native || settling) return
          try {
            if (
              (await SpeechRecognition.isListening()).listening ||
              !native ||
              settling
            )
              return
            if (!interim)
              error.value = 'El dictado finalizó sin reconocer palabras.'
            settling = setTimeout(finishDictation, 900)
          } catch {
            await finishDictation()
          }
        }, 1500)
      } else {
        const API = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!API)
          throw Error(
            'Este navegador no admite dictado. Puedes grabar una nota de voz.',
          )
        web = new API()
        web.lang = 'es-CO'
        web.interimResults = true
        web.continuous = true
        web.onresult = (event) => {
          interim = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const words = event.results[i][0].transcript
            if (event.results[i].isFinal) onTranscript(words, true)
            else interim += words
          }
          onTranscript(interim, false)
        }
        web.onerror = (e) => {
          error.value =
            e.error === 'not-allowed'
              ? 'Permite el acceso al micrófono en tu navegador.'
              : 'El dictado se interrumpió (' + e.error + ').'
        }
        web.onend = finishDictation
        web.start()
        mode.value = 'dictating'
      }
    } catch (e) {
      error.value = e.message || 'No se pudo iniciar el dictado.'
      await finishDictation()
    }
  }
  function release() {
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    clearTimeout(timer)
  }
  async function record() {
    if (mode.value !== 'idle') return
    mode.value = 'starting'
    error.value = ''
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error(
          'La grabación requiere un navegador compatible y una conexión HTTPS o local.',
        )
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (disposed) {
        release()
        return
      }
      const mimeType = [
        'audio/webm;codecs=opus',
        'audio/mp4',
        'audio/webm',
      ].find((t) => MediaRecorder.isTypeSupported(t))
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks = [],
        started = Date.now()
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = () => {
        error.value = 'La grabación se interrumpió.'
        release()
        mode.value = 'idle'
      }
      recorder.onstop = () => {
        const blob = new Blob(chunks, {
          type: recorder.mimeType || mimeType || 'audio/webm',
        })
        if (blob.size)
          onClip({
            id: uid(),
            blob,
            duration: (Date.now() - started) / 1000,
            createdAt: started,
          })
        release()
        recorder = null
        mode.value = 'idle'
      }
      recorder.start()
      mode.value = 'recording'
      timer = setTimeout(stop, 120000)
    } catch (e) {
      release()
      mode.value = 'idle'
      error.value =
        e.name === 'NotAllowedError'
          ? 'Permite el acceso al micrófono para grabar.'
          : e.message
    }
  }
  async function stop() {
    clearTimeout(timer)
    if (recorder?.state === 'recording') {
      mode.value = 'stopping'
      recorder.stop()
    }
    if (web) web.stop()
    if (native) {
      try {
        await SpeechRecognition.stop()
      } catch {
        error.value = 'El servicio de voz finalizó.'
      }
      clearTimeout(settling)
      settling = setTimeout(finishDictation, 900)
    }
  }
  onBeforeUnmount(() => {
    disposed = true
    if (native) commit()
    stop()
  })
  return { mode, error, dictate, record, stop }
}
