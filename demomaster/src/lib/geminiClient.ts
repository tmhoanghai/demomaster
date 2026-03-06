import { sendMessage } from '../geminiService';
import { Message } from '../types';

export const geminiClient = {
  chat: async (prompt: string, history: Message[]) => {
    return await sendMessage(prompt, history);
  }
};
