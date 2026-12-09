<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
}

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    context?: string
    welcome: string
    suggestions?: string[]
    answer: (question: string) => string
    typingDelay?: number
  }>(),
  { subtitle: 'AI assistant', context: undefined, suggestions: () => [], typingDelay: 800 },
)

const open = ref(false)
const draft = ref('')
const typing = ref(false)
const listEl = ref<HTMLElement | null>(null)

let nextId = 1
const messages = ref<ChatMessage[]>([{ id: nextId++, role: 'assistant', text: props.welcome }])
let timer: ReturnType<typeof setTimeout> | undefined

function send(text: string = draft.value) {
  const question = text.trim()
  if (!question || typing.value) return
  messages.value.push({ id: nextId++, role: 'user', text: question })
  draft.value = ''
  // Answer is built now so it reflects the filters at the moment the question was asked.
  const reply = props.answer(question)
  typing.value = true
  timer = setTimeout(() => {
    typing.value = false
    messages.value.push({ id: nextId++, role: 'assistant', text: reply })
  }, props.typingDelay)
}

async function scrollToBottom() {
  await nextTick()
  const el = listEl.value
  if (el) el.scrollTop = el.scrollHeight
}

watch(() => [messages.value.length, typing.value, open.value], scrollToBottom)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <v-btn
    v-show="!open"
    icon="mdi-chat-processing-outline"
    color="primary"
    size="x-large"
    elevation="6"
    class="chat-fab"
    :aria-label="`Open ${title}`"
    @click="open = true"
  />

  <v-navigation-drawer
    v-model="open"
    location="right"
    temporary
    :width="380"
    color="background"
    class="chat-drawer"
  >
    <div class="chat">
      <header class="chat__header">
        <div class="chat__avatar" aria-hidden="true">
          <v-icon icon="mdi-creation" size="18" color="primary" />
        </div>
        <div class="flex-grow-1">
          <div class="ff-section-title">{{ title }}</div>
          <div class="ff-caption text-muted">{{ subtitle }}</div>
        </div>
        <v-btn icon="mdi-close" variant="text" size="small" aria-label="Close chat" @click="open = false" />
      </header>

      <div v-if="context" class="chat__context ff-caption text-muted">
        <v-icon icon="mdi-filter-variant" size="14" />
        {{ context }}
      </div>

      <div ref="listEl" class="chat__messages" role="log" aria-live="polite">
        <template v-for="(m, i) in messages" :key="m.id">
          <div :class="['chat__row', `chat__row--${m.role}`]">
            <div :class="['chat__bubble', `chat__bubble--${m.role}`, 'ff-body']">{{ m.text }}</div>
          </div>
          <div v-if="i === 0 && suggestions.length" class="chat__suggestions">
            <v-chip
              v-for="s in suggestions"
              :key="s"
              variant="outlined"
              rounded="lg"
              size="small"
              class="chat__suggestion"
              :disabled="typing"
              @click="send(s)"
            >
              {{ s }}
            </v-chip>
          </div>
        </template>

        <div v-if="typing" class="chat__row chat__row--assistant">
          <div class="chat__bubble chat__bubble--assistant chat__typing" aria-label="Assistant is typing">
            <span /><span /><span />
          </div>
        </div>
      </div>

      <footer class="chat__footer">
        <v-text-field
          v-model="draft"
          placeholder="Ask about your operations…"
          variant="outlined"
          density="comfortable"
          hide-details
          autocomplete="off"
          aria-label="Ask a question"
          @keydown.enter.prevent="send()"
        >
          <template #append-inner>
            <v-btn
              icon="mdi-send"
              size="small"
              variant="text"
              color="primary"
              :disabled="!draft.trim() || typing"
              aria-label="Send"
              @click="send()"
            />
          </template>
        </v-text-field>
      </footer>
    </div>
  </v-navigation-drawer>
</template>

<style scoped>
.chat-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1004;
}

.chat-drawer {
  border-left: 1px solid rgb(var(--v-theme-border)) !important;
}

.chat {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.chat__header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 16px 20px;
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.chat__avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.16);
}

.chat__context {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.chat__messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
}

.chat__row {
  display: flex;
}

.chat__row--user {
  justify-content: flex-end;
}

.chat__bubble {
  max-width: 85%;
  padding: 10px 14px;
  border-radius: 12px;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.chat__bubble--user {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  border-bottom-right-radius: 4px;
}

.chat__bubble--assistant {
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgb(var(--v-theme-border));
  border-bottom-left-radius: 4px;
}

.chat__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chat__suggestion {
  color: rgb(var(--v-theme-muted));
  border-color: rgb(var(--v-theme-border));
  font-weight: 500;
}

.chat__typing {
  display: inline-flex;
  gap: 4px;
  padding: 14px 16px;
}

.chat__typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-muted));
  animation: chat-typing 1s infinite ease-in-out;
}

.chat__typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.chat__typing span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes chat-typing {
  0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
  30% { opacity: 1; transform: translateY(-3px); }
}

@media (prefers-reduced-motion: reduce) {
  .chat__typing span { animation: none; opacity: 0.6; }
}

.chat__footer {
  padding: 16px 20px 20px;
  background: rgb(var(--v-theme-surface));
  border-top: 1px solid rgb(var(--v-theme-border));
}
</style>
