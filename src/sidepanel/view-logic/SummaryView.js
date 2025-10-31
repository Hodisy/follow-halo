import { computed, toRefs } from "vue";

export function useSummaryView(props) {
  const { selectedMode, nanoAvailable } = toRefs(props);

  const privacyLevel = computed(() => {
    if (selectedMode.value === "nano" && nanoAvailable.value) {
      return { level: "High", color: "#10b981" };
    }
    return { level: "Medium", color: "#f59e0b" };
  });

  return {
    privacyLevel,
  };
}
