import STORAGE from "../config/storageKeys.js";
import storageService from "../services/StorageService.js";

const STORAGE_ENABLED = true;

class ChatRepository {
  async listConversations() {
    const data = await this.getStorageData();
    return data.conversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  async getConversation(id) {
    const data = await this.getStorageData();
    return data.conversations.find((c) => c.id === id) || null;
  }

  async createConversation({ title = "New conversation", providerPreference = null } = {}) {
    const data = await this.getStorageData();

    const conversation = {
      id: `chat_${Date.now()}`,
      title,
      messages: [],
      providerPreference,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    data.conversations.push(conversation);
    await this.saveStorageData(data);
    return conversation;
  }

  async addMessage(conversationId, message) {
    const data = await this.getStorageData();
    const conversation = data.conversations.find((c) => c.id === conversationId);

    if (!conversation) throw new Error("Conversation not found");

    const msg = {
      id: `msg_${Date.now()}`,
      ...message,
      createdAt: new Date().toISOString(),
    };

    conversation.messages.push(msg);
    conversation.updatedAt = new Date().toISOString();

    await this.saveStorageData(data);
    return msg;
  }

  async renameConversation(id, title) {
    const data = await this.getStorageData();
    const conversation = data.conversations.find((c) => c.id === id);

    if (!conversation) return false;

    conversation.title = title;
    conversation.updatedAt = new Date().toISOString();
    await this.saveStorageData(data);
    return true;
  }

  async deleteConversation(id) {
    const data = await this.getStorageData();
    data.conversations = data.conversations.filter((c) => c.id !== id);
    await this.saveStorageData(data);
    return true;
  }

  async clear() {
    await this.saveStorageData({ conversations: [], messages: {} });
  }

  async getStorageData() {
    if (!STORAGE_ENABLED) {
      return { conversations: [], messages: {} };
    }
    return (await storageService.get(STORAGE.chatState)) || { conversations: [], messages: {} };
  }

  async saveStorageData(data) {
    if (!STORAGE_ENABLED) return;
    await storageService.set(STORAGE.chatState, data);
  }
}

export default new ChatRepository();
