import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Message, ChatState } from './types';
import { geminiClient } from './lib/geminiClient';
import { shadowBrain } from './lib/shadowBrain';
import { ICONS, APP_NAME, INITIAL_MESSAGE } from './constants';
import MarkdownRenderer from './components/MarkdownRenderer';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [state, setState] = useState<ChatState>({
    messages: [
      {
        id: 'initial',
        role: 'assistant',
        content: INITIAL_MESSAGE,
        timestamp: Date.now(),
      },
    ],
    isLoading: false,
    error: null,
  });
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages]);

  const handleSend = async () => {
    if (!input.trim() || state.isLoading) return;

    const userMessage: Message = {
      id: shadowBrain.generateId(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isLoading: true,
      error: null,
    }));
    setInput('');

    try {
      const fullReply = await geminiClient.chat(input, state.messages);
      
      const assistantMessage: Message = {
        id: shadowBrain.generateId(),
        role: 'assistant',
        content: '', // Start empty for streaming simulation
        timestamp: Date.now(),
      };

      setState(prev => ({
        ...prev,
        messages: [...prev.messages, assistantMessage],
        isLoading: false,
      }));

      await shadowBrain.simulateStreaming(fullReply, (chunk) => {
        setState(prev => ({
          ...prev,
          messages: prev.messages.map(m => 
            m.id === assistantMessage.id ? { ...m, content: chunk } : m
          ),
        }));
      });

    } catch (err: any) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err.message || 'Something went wrong',
      }));
    }
  };

  const clearChat = () => {
    setState({
      messages: [
        {
          id: 'initial',
          role: 'assistant',
          content: INITIAL_MESSAGE,
          timestamp: Date.now(),
        },
      ],
      isLoading: false,
      error: null,
    });
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-black/20 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ICONS.Sparkles className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{APP_NAME}</h1>
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">Powered by Gemini 3</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-400 hover:text-zinc-100"
          title="Clear Chat"
        >
          <ICONS.Trash2 className="w-5 h-5" />
        </button>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto px-4 py-8 scrollbar-thin scrollbar-thumb-zinc-800">
        <div className="max-w-3xl mx-auto space-y-8">
          <AnimatePresence initial={false}>
            {state.messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-4 group",
                  message.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1",
                  message.role === 'user' ? "bg-zinc-800" : "bg-emerald-500/10 text-emerald-500"
                )}>
                  {message.role === 'user' ? <ICONS.User className="w-5 h-5" /> : <ICONS.Bot className="w-5 h-5" />}
                </div>
                
                <div className={cn(
                  "flex flex-col max-w-[85%]",
                  message.role === 'user' ? "items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-4 py-3 rounded-2xl text-[15px] leading-relaxed",
                    message.role === 'user' 
                      ? "bg-zinc-800 text-zinc-100 rounded-tr-none" 
                      : "bg-white/5 text-zinc-200 rounded-tl-none border border-white/5"
                  )}>
                    <MarkdownRenderer content={message.content} />
                  </div>
                  <span className="text-[10px] text-zinc-600 mt-1 px-1">
                    {shadowBrain.formatTimestamp(message.timestamp)}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {state.isLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4 items-center text-zinc-500"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <ICONS.Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
              </div>
              <span className="text-sm italic tracking-wide">demoMaster is thinking...</span>
            </motion.div>
          )}

          {state.error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
              {state.error}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="p-6 bg-gradient-to-t from-black to-transparent">
        <div className="max-w-3xl mx-auto relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Message demoMaster..."
            className="w-full bg-zinc-900 border border-white/10 rounded-2xl px-5 py-4 pr-14 focus:outline-none focus:border-emerald-500/50 transition-all resize-none min-h-[60px] max-h-[200px] shadow-2xl"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || state.isLoading}
            className={cn(
              "absolute right-3 bottom-3 p-2 rounded-xl transition-all",
              input.trim() && !state.isLoading 
                ? "bg-emerald-500 text-black hover:scale-105 active:scale-95" 
                : "bg-zinc-800 text-zinc-600"
            )}
          >
            <ICONS.Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-center text-[10px] text-zinc-600 mt-4 uppercase tracking-widest">
          demoMaster can make mistakes. Check important info.
        </p>
      </footer>
    </div>
  );
}
