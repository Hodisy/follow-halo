import { ref, onMounted, onUnmounted, watch } from "vue";
import { launchConfetti } from "../utils/confetti.js";

const FUNNY_PHRASES = [
  "Teaching AI to read minds...",
  "Consulting the magic 8-ball...",
  "Brewing some digital coffee...",
  "Summoning the code wizards...",
  "Polishing the crystal ball...",
  "Asking the rubber duck...",
  "Counting backwards from infinity...",
  "Reticulating splines...",
  "Dividing by zero safely...",
  "Untangling the spaghetti code...",
  "Feeding the hamsters...",
  "Calibrating the flux capacitor...",
  "Downloading more RAM...",
  "Reversing the polarity...",
  "Checking for plot holes...",
  "Waking up the neurons...",
  "Compiling the gibberish...",
  "Deploying the unicorns...",
  "Optimizing the chaos...",
  "Making it look effortless...",
];

export function useCompletionDisplayView(props) {
  const currentPhrase = ref("");
  const showConfetti = ref(false);
  let phraseInterval = null;

  const getRandomPhrase = () => {
    const randomIndex = Math.floor(Math.random() * FUNNY_PHRASES.length);
    return FUNNY_PHRASES[randomIndex];
  };

  const startPhraseRotation = () => {
    currentPhrase.value = getRandomPhrase();
    phraseInterval = setInterval(() => {
      currentPhrase.value = getRandomPhrase();
    }, 3000);
  };

  const stopPhraseRotation = () => {
    if (phraseInterval) {
      clearInterval(phraseInterval);
      phraseInterval = null;
    }
  };

  watch(
    () => props.isLoading,
    (newValue) => {
      if (newValue) {
        startPhraseRotation();
      } else {
        stopPhraseRotation();
      }
    },
    { immediate: true }
  );

  watch(
    () => props.completion,
    (newValue) => {
      if (newValue) {
        showConfetti.value = true;
        launchConfetti({ count: 100, duration: 3000 });
        setTimeout(() => {
          showConfetti.value = false;
        }, 3000);
      }
    }
  );

  onMounted(() => {
    if (props.isLoading) {
      startPhraseRotation();
    }
  });

  onUnmounted(() => {
    stopPhraseRotation();
  });

  return {
    currentPhrase,
    showConfetti,
  };
}
