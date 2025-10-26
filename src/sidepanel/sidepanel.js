import { createApp } from "vue";
import HaloDock from "./HaloDock.vue";
import "../styles/theme.css";

window.getContentState = async () => {
  return await window.sendToContent({ type: "GET_STATE" });
};

const app = createApp(HaloDock);
app.mount("#app");

chrome.runtime.connect({ name: "halo-sidepanel" });

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "CLOSE_SIDEPANEL") {
    window.close();
  }
});
