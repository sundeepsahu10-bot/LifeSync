
import { useEffect, useRef, useState } from 'react'
import { requestNotificationPermission } from '../lib/notifications'
import {
  generateDailyPlan,
  type PlannerActivity,
} from '../lib/plannerAI'
import type { ItemCategory } from '../types'

interface SpeechRecognitionResult {
  readonly resultIndex: number
  readonly results: SpeechRecognitionResultList
}

interface SpeechRecognitionErrorEvent {
  readonly error: string
}

interface SpeechRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionResult) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition
}

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

interface VoiceReminderProps {
  onAdd: (
    title: string,
    dueDate: string,
    category: ItemCategory,
    reminderTime?: string,
  ) => void
  onAddPlan?: (activities: PlannerActivity[]) => void
}

export function VoiceReminder({
  onAdd,
  onAddPlan,
}: VoiceReminderProps) {
  const [plannerInput, setPlannerInput] = useState('')
  const [plannerResult, setPlannerResult] =
    useState<Awaited<ReturnType<typeof generateDailyPlan>> | null>(null)

  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [status, setStatus] = useState(
    'Type or speak naturally to create reminders and schedules.',
  )
  const [transcript, setTranscript] = useState('')

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const transcriptRef = useRef('')
  const originalRequestRef = useRef('')
  const isListeningRef = useRef(false)

  function getToday(): string {
    const now = new Date()

    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
  }

  function formatDate(date: string): string {
    const parsedDate = new Date(`${date}T12:00:00`)

    if (Number.isNaN(parsedDate.getTime())) return date

    return parsedDate.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  function speakResponse(message: string) {
    if (!('speechSynthesis' in window) || !message.trim()) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(message)
    utterance.lang = 'en-IN'
    utterance.rate = 1
    utterance.pitch = 1

    window.speechSynthesis.speak(utterance)
  }

  // The same AI function handles both typed and spoken requests.
  async function submitToAI(input: string) {
    const request = input.trim()

    if (!request) {
      setAiError('Please type or speak what you want to schedule.')
      return
    }

    if (aiLoading) return

    const isUpdating = plannerResult !== null

    if (!isUpdating) {
      originalRequestRef.current = request
    }

    setAiLoading(true)
    setAiError('')
    setStatus('Gemma is understanding your request...')

    try {
      const result = await generateDailyPlan(
        originalRequestRef.current || request,
        getToday(),
        isUpdating ? plannerResult.activities : undefined,
        isUpdating ? request : undefined,
      )

      setPlannerResult(result)
      setPlannerInput('')

      const responseMessage = [
        result.summary,
        ...result.questions,
      ].filter(Boolean).join(' ')

      setStatus(
        result.questions.length > 0
          ? 'Gemma needs a little more information.'
          : 'Your schedule is ready for review.',
      )

      speakResponse(responseMessage)

      console.log('LifeSync AI Assistant Result:', result)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong while processing your request.'

      setAiError(message)
      setStatus('I could not process that request.')
    } finally {
      setAiLoading(false)
    }
  }

  function startVoiceInput() {
    if (isListeningRef.current) {
      recognitionRef.current?.stop()
      return
    }

    const speechWindow = window as SpeechWindow

    const SpeechRecognitionAPI =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition

    if (!SpeechRecognitionAPI) {
      setStatus(
        'Speech recognition is not supported in this browser. Please use Chrome or type your request.',
      )
      return
    }

    const recognition = new SpeechRecognitionAPI()

    recognition.lang = 'en-IN'
    recognition.continuous = false
    recognition.interimResults = true

    transcriptRef.current = ''
    setTranscript('')
    setAiError('')

    recognitionRef.current = recognition
    isListeningRef.current = true
    setIsListening(true)
    setStatus('Listening... Tell me what you want to schedule.')

    recognition.onresult = (event) => {
      const spokenText = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join('')

      transcriptRef.current = spokenText
      setTranscript(spokenText)
    }

    recognition.onerror = (event) => {
      isListeningRef.current = false
      setIsListening(false)
      recognitionRef.current = null

      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        setStatus(
          'Microphone access was denied. Allow microphone access in your browser settings.',
        )
      } else {
        setStatus(`Voice recognition error: ${event.error}.`)
      }
    }

    recognition.onend = () => {
      recognitionRef.current = null
      isListeningRef.current = false
      setIsListening(false)

      const spokenText = transcriptRef.current.trim()

      if (spokenText) {
        void submitToAI(spokenText)
      } else {
        setStatus('I did not hear anything. Please try again.')
      }
    }

    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      isListeningRef.current = false
      setIsListening(false)
      setStatus('Could not start the microphone. Please try again.')
    }
  }

  

  function handleTextSubmit() {
    void submitToAI(plannerInput)
  }

  function confirmAndSavePlan() {
    if (!plannerResult) {
      setAiError('There is no schedule to save.')
      return
    }

    if (plannerResult.activities.length === 0) {
      setAiError('There are no activities to save.')
      return
    }

    if (plannerResult.questions.length > 0) {
      setAiError(
        'Please answer the AI questions before saving your schedule.',
      )
      return
    }

    if (onAddPlan) {
      onAddPlan(plannerResult.activities)
    } else {
      plannerResult.activities.forEach((activity) => {
        onAdd(
          activity.title,
          activity.date,
          'reminder',
          activity.startTime || undefined,
        )
      })
    }

    setPlannerResult(null)
    setPlannerInput('')
    originalRequestRef.current = ''
    setAiError('')
    setStatus('Your activities have been saved to LifeSync.')
    speakResponse('Your schedule has been saved successfully.')
  }

  function discardPlan() {
    setPlannerResult(null)
    setPlannerInput('')
    originalRequestRef.current = ''
    setAiError('')
    setStatus('The proposed schedule has been discarded.')
  }

  async function enableNotifications() {
    try {
      const granted = await requestNotificationPermission()

      if (granted) {
        setStatus('Notifications enabled successfully.')
      } else {
        setStatus(
          'Notifications are not enabled. Please allow them in your browser settings.',
        )
      }
    } catch {
      setStatus('Could not request notification permission.')
    }
  }

  useEffect(() => {
    return () => {
      isListeningRef.current = false

      try {
        recognitionRef.current?.stop()
      } catch {
        // Recognition may already have stopped.
      }

      window.speechSynthesis?.cancel()
    }
  }, [])

  return (
    <section
      className="voice-reminder"
      aria-labelledby="voice-reminder-title"
    >
      <div className="voice-reminder-header">
        <div>
          <h2 id="voice-reminder-title">
            LifeSync AI Assistant
          </h2>
          <p>
            Tell LifeSync what you need to remember or how you want
            to organize your day. You can type or speak naturally.
          </p>
        </div>
      </div>

      <div className="voice-reminder-controls">
        <button
          type="button"
          className="voice-reminder-mic"
          onClick={startVoiceInput}
          disabled={aiLoading}
        >
          <span aria-hidden="true">
            {isListening ? '⏹️' : '🎙️'}
          </span>
          <span>
            {isListening ? 'Stop Listening' : 'Speak to LifeSync'}
          </span>
        </button>

        <button
          type="button"
          onClick={enableNotifications}
        >
          Enable notifications
        </button>
      </div>

      <div className="voice-reminder-ai-test">
        <h3>
          {plannerResult
            ? 'Continue Your Conversation'
            : 'What would you like to schedule?'}
        </h3>

        <p>
          {plannerResult
            ? 'Answer Gemma’s questions or describe any changes. Your existing proposed schedule will be preserved.'
            : 'Create one reminder, several reminders, or describe your entire day in one message.'}
        </p>

        <textarea
          value={plannerInput}
          onChange={(event) => setPlannerInput(event.target.value)}
          placeholder={
            plannerResult
              ? 'Example: Make lunch 45 minutes and move DMDW study to 10 AM.'
              : 'Example: Remind me to submit my assignment tomorrow at 10 AM. Also schedule DMDW study from 2 to 4 PM and gym at 6 PM.'
          }
          rows={5}
          disabled={aiLoading || isListening}
          style={{
            width: '100%',
            padding: '12px',
            marginTop: '12px',
            resize: 'vertical',
            font: 'inherit',
          }}
        />

        <button
          type="button"
          onClick={handleTextSubmit}
          disabled={aiLoading || isListening || !plannerInput.trim()}
        >
          {aiLoading
            ? '🧠 Gemma is thinking...'
            : plannerResult
              ? 'Send to Gemma'
              : 'Create My Schedule'}
        </button>

        {transcript && (
          <div>
            <strong>What I heard:</strong>
            <p>{transcript}</p>
          </div>
        )}

        {aiError && (
          <p role="alert">
            {aiError}
          </p>
        )}

        {plannerResult && (
          <div className="planner-preview">
            <h3>Your Proposed Schedule</h3>

            {plannerResult.summary && (
              <p>{plannerResult.summary}</p>
            )}

            {plannerResult.activities.length > 0 ? (
              <div className="planner-activities">
                {plannerResult.activities.map((activity, index) => (
                  <div
                    key={`${activity.date}-${activity.startTime}-${index}`}
                    className="planner-activity"
                    style={{
                      padding: '12px',
                      marginTop: '10px',
                      border: '1px solid var(--border-color, #ddd)',
                      borderRadius: '10px',
                    }}
                  >
                    <strong>
                      {index + 1}. {activity.title}
                    </strong>

                    <p>
                      Date: {formatDate(activity.date)}
                    </p>

                    <p>
                      Time: {activity.startTime || 'Not specified'}
                      {activity.endTime
                        ? ` – ${activity.endTime}`
                        : ''}
                    </p>

                    {activity.duration && (
                      <p>
                        Duration: {activity.duration} minutes
                      </p>
                    )}

                    <p>
                      Category: {activity.category}
                    </p>

                    {activity.detail && (
                      <p>Details: {activity.detail}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p>
                Gemma needs more information before preparing your activities.
              </p>
            )}

            {plannerResult.questions.length > 0 && (
              <div>
                <h4>Gemma needs to know</h4>
                <ul>
                  {plannerResult.questions.map((question, index) => (
                    <li key={index}>{question}</li>
                  ))}
                </ul>
              </div>
            )}

            {plannerResult.conflicts.length > 0 && (
              <div>
                <h4>Scheduling conflicts</h4>
                <ul>
                  {plannerResult.conflicts.map((conflict, index) => (
                    <li key={index}>{conflict}</li>
                  ))}
                </ul>
              </div>
            )}

            {plannerResult.questions.length > 0 && (
              <p role="status">
                Answer Gemma's questions using the text box or microphone
                above before saving.
              </p>
            )}

            <div className="planner-actions">
              <button
                type="button"
                onClick={confirmAndSavePlan}
                disabled={
                  aiLoading ||
                  plannerResult.questions.length > 0 ||
                  plannerResult.activities.length === 0
                }
              >
                Confirm &amp; Save Schedule
              </button>

              <button
                type="button"
                onClick={discardPlan}
                disabled={aiLoading}
              >
                Discard Schedule
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="voice-reminder-confirmation">
        <p role="status" aria-live="polite">
          {status}
        </p>

        {isListening && (
          <p>🎙️ Listening for your request...</p>
        )}
      </div>
    </section>
  )
}
