import { Message } from '../types';

export const shadowBrain = {
  generateId: () => Math.random().toString(36).substring(2, 15),
  formatTimestamp: (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  
  // Simulation of streaming effect
  simulateStreaming: async (text: string, onChunk: (chunk: string) => void) => {
    const words = text.split(' ');
    let current = '';
    for (let i = 0; i < words.length; i++) {
      current += words[i] + (i === words.length - 1 ? '' : ' ');
      onChunk(current);
      await new Promise(resolve => setTimeout(resolve, Math.random() * 30 + 10));
    }
  }
};
