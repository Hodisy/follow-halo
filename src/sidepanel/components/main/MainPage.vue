<script setup>
import Suggestions from "./Suggestions.vue";
import CurrentGoal from "./CurrentGoal.vue";
import TaskInput from "./TaskInput.vue";
import TaskTodoList from "./TaskTodoList.vue";
import CompletionDisplay from "./CompletionDisplay.vue";
import { useMainPageView } from "../../view-logic/MainPageView.js";

const props = defineProps({
  chat: {
    type: Object,
    required: true,
  },
  vision: {
    type: Object,
    required: true,
  },
  currentUrl: {
    type: String,
    default: "",
  },
  language: {
    type: String,
    default: "en-US",
  },
});

const emit = defineEmits(["update:showLlmBoxes"]);

const {
  currentTask,
  submittedTask,
  isProcessing,
  nanoContent,
  nanoStatus,
  cloudContent,
  cloudStatus,
  webSearchResults,
  todos,
  todosLoading,
  goalActive,
  completionResponse,
  streamingSuggestions,
  suggestionsStreaming,
  showLlmBoxes,
  agentActivity,
  handleSuggestionSelect,
  toggleLlmBoxes,
  handleTaskSubmit,
  handleRegenerate,
  handleCancelGoal,
  handleToggleTodo,
  handleTodoHover,
  handleTodoLeave,
  handleSuggestionsStreamUpdate,
} = useMainPageView(props, emit);

defineExpose({
  showLlmBoxes,
  toggleLlmBoxes,
  nanoContent,
  nanoStatus,
  cloudContent,
  cloudStatus,
  webSearchResults,
  streamingSuggestions,
  suggestionsStreaming,
  completionResponse,
  agentActivity,
});
</script>

<template>
  <div class="main-page">
    <div class="main-content">
      <TaskInput
        v-if="!submittedTask"
        :disabled="isProcessing"
        :current-task="currentTask"
        @submit="handleTaskSubmit"
      />

      <Suggestions
        v-if="!submittedTask"
        :chat="chat"
        :current-url="currentUrl"
        :has-steps="isProcessing || !!submittedTask"
        @select="handleSuggestionSelect"
        @regenerate="handleRegenerate"
        @stream-update="handleSuggestionsStreamUpdate"
      />

      <template v-if="!showLlmBoxes">
        <CompletionDisplay
          v-if="goalActive && submittedTask"
          :completion="completionResponse"
          :is-loading="isProcessing && todos.every((t) => t.state === 'completed')"
        />

        <CurrentGoal
          v-if="goalActive && submittedTask && !completionResponse"
          :goal="submittedTask"
          :is-processing="isProcessing"
          @cancel-goal="handleCancelGoal"
        />

        <TaskTodoList
          v-if="goalActive && (todos.length > 0 || todosLoading)"
          :todos="todos"
          :is-loading="todosLoading"
          @toggle-todo="handleToggleTodo"
          @hover-todo="handleTodoHover"
          @leave-todo="handleTodoLeave"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.main-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
}
</style>
