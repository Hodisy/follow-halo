<script setup>
import { ref, onMounted, nextTick, watch, computed } from "vue";
import { Check, Circle, ListTodo, Lock, Loader2 } from "lucide-vue-next";

const props = defineProps({
  todos: {
    type: Array,
    default: () => [],
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["toggle-todo", "hover-todo", "leave-todo"]);

const todoListScrollRef = ref(null);
const isScrollable = ref(false);

const toggleTodo = (index) => {
  const todo = props.todos[index];
  // Only allow toggle if ready or completed
  if (todo && (todo.state === "ready" || todo.state === "completed")) {
    emit("toggle-todo", index);
  }
};

const handleMouseEnter = (index) => {
  const todo = props.todos[index];
  // Only allow hover if ready or completed
  if (todo && (todo.state === "ready" || todo.state === "completed")) {
    emit("hover-todo", index);
  }
};

const handleMouseLeave = (index) => {
  emit("leave-todo", index);
};

const getTodoIcon = (todo) => {
  if (!todo) return Circle;
  if (todo.state === "completed") return Check;
  if (todo.state === "loading") return Loader2;
  if (todo.state === "locked") return Lock;
  return Circle; // ready state
};

const getTodoClass = (todo) => {
  if (!todo) return "";
  const classes = [];
  if (todo.state === "completed") classes.push("completed");
  if (todo.state === "loading") classes.push("loading");
  if (todo.state === "locked") classes.push("locked");
  if (todo.state === "ready") classes.push("ready");
  return classes.join(" ");
};

const checkScrollable = () => {
  if (todoListScrollRef.value) {
    const element = todoListScrollRef.value;
    isScrollable.value = element.scrollHeight > element.clientHeight;
  }
};

watch(
  () => props.todos,
  async () => {
    await nextTick();
    checkScrollable();
  },
  { deep: true }
);

onMounted(() => {
  checkScrollable();
  window.addEventListener("resize", checkScrollable);
});
</script>

<template>
  <div v-if="todos.length > 0 || isLoading" class="todo-list-container">
    <div class="todo-header">
      <ListTodo :size="16" class="header-icon" />
      <span>Task Steps</span>
    </div>

    <div v-if="isLoading && todos.length === 0" class="loading-state">
      <div class="skeleton-item" v-for="i in 5" :key="i"></div>
    </div>

    <div v-else class="todo-list-scroll" ref="todoListScrollRef">
      <div class="todo-list">
        <div
          v-for="(todo, index) in todos"
          :key="index"
          class="todo-item"
          :class="getTodoClass(todo)"
          @click="toggleTodo(index)"
          @mouseenter="handleMouseEnter(index)"
          @mouseleave="handleMouseLeave(index)"
        >
          <component
            :is="getTodoIcon(todo)"
            :size="20"
            class="todo-icon"
            :class="{
              completed: todo.state === 'completed',
              spinning: todo.state === 'loading',
            }"
          />
          <span class="todo-text">{{ todo.text }}</span>
        </div>
      </div>
      <div class="scroll-fade-bottom" v-show="isScrollable"></div>
    </div>
  </div>
</template>

<style scoped>
.todo-list-container {
  padding: 0;
  background: transparent;
}

.todo-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--spacing-lg);
}

.header-icon {
  color: var(--color-muted);
}

.loading-state {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  height: 225px;
  padding-right: var(--spacing-sm);
}

.skeleton-item {
  height: 40px;
  background: linear-gradient(
    90deg,
    var(--color-background) 0%,
    rgba(226, 232, 240, 0.6) 50%,
    var(--color-background) 100%
  );
  background-size: 200% 100%;
  border-radius: var(--radius-sm);
  animation: shimmer 2s ease-in-out infinite;
  flex-shrink: 0;
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.todo-list-scroll {
  position: relative;
  max-height: 365px;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: var(--spacing-sm);

  /* Custom scrollbar */
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.5) transparent;
}

.todo-list-scroll::-webkit-scrollbar {
  width: 6px;
}

.todo-list-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.todo-list-scroll::-webkit-scrollbar-thumb {
  background-color: rgba(148, 163, 184, 0.5);
  border-radius: 3px;
  transition: background-color 0.2s ease;
}

.todo-list-scroll::-webkit-scrollbar-thumb:hover {
  background-color: rgba(148, 163, 184, 0.8);
}

.scroll-fade-bottom {
  position: sticky;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: linear-gradient(to top, var(--color-background) 0%, transparent 100%);
  pointer-events: none;
  margin-top: -60px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding-bottom: var(--spacing-md);
}

.todo-item {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-md);
  cursor: pointer;
  padding: 0;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.todo-item.ready:hover,
.todo-item.completed:hover {
  transform: translateX(4px);
}

.todo-item.locked,
.todo-item.loading {
  cursor: not-allowed;
  opacity: 0.5;
}

.todo-item.locked:hover,
.todo-item.loading:hover {
  transform: none;
}

.todo-item.completed {
  opacity: 0.7;
}

.todo-icon {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--color-muted);
  transition: all 0.2s ease;
}

.todo-icon.completed {
  color: #10b981;
  stroke-width: 2.5;
  animation: checkPop 0.3s ease;
}

.todo-icon.spinning {
  color: var(--color-primary);
  animation: spin 1s linear infinite;
}

@keyframes checkPop {
  0% {
    transform: scale(0.8);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.todo-text {
  flex: 1;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  line-height: 1.5;
  font-weight: 500;
}

.todo-item.completed .todo-text {
  text-decoration: line-through;
  color: var(--color-muted);
}
</style>
