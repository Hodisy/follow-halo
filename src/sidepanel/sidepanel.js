import { createApp } from "vue";
import "../styles/theme.css";
import App from "./App.vue";

window.getContentState = async () => {
  return await window.sendToContent({ type: "GET_STATE" });
};

const app = createApp(App);
app.mount("#app");

chrome.runtime.connect({ name: "halo-sidepanel" });

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "CLOSE_SIDEPANEL") {
    window.close();
  }
});
