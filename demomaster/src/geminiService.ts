import { Message } from './types';

export async function sendMessage(message: string, history: Message[]) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      history: history.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        content: m.content,
      })),
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to send message');
  }

  const data = await response.json();
  return data.reply as string;
}
