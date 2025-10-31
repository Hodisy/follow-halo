import { computed } from "vue";

export function useCurrentGoalView(props) {
  const displayGoal = computed(() => {
    if (!props.goal) return "";
    return props.goal.trim();
  });

  const statusText = computed(() => {
    if (props.isProcessing) {
      return "Working on it...";
    }
    return "Completed";
  });

  return {
    displayGoal,
    statusText,
  };
}
