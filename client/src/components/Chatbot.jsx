import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, Minimize2, Bot, User as UserIcon, Loader2 } from 'lucide-react';
import { chatbotAPI } from '../lib/api';
import { useI18n } from '../contexts/I18nContext';

export const Chatbot = () => {
  const { t, language } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const nextIdRef = useRef(1);

  const welcomeMessage = useMemo(
    () => ({
      id: 'welcome',
      role: 'assistant',
      content: t('chatbot.welcome'),
      suggestions: t('chatbot.suggestions', { returnObjects: true }) || []
    }),
    [t]
  );

  const messages = useMemo(() => [welcomeMessage, ...history], [welcomeMessage, history]);

  useEffect(() => {
    if (isOpen && endRef.current && typeof endRef.current.scrollIntoView === 'function') {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? inputValue).trim();
    if (!text || isLoading) return;

    nextIdRef.current += 1;
    const userMsg = {
      id: `user-${nextIdRef.current}`,
      role: 'user',
      content: text
    };
    setHistory((prev) => [...prev, userMsg]);
    if (!textOverride) setInputValue('');
    setIsLoading(true);

    try {
      const data = await chatbotAPI.sendMessage(text, language);
      nextIdRef.current += 1;
      setHistory((prev) => [
        ...prev,
        {
          id: `bot-${nextIdRef.current}`,
          role: 'assistant',
          content: data.message,
          suggestions: data.suggestions || []
        }
      ]);
    } catch {
      nextIdRef.current += 1;
      setHistory((prev) => [
        ...prev,
        {
          id: `err-${nextIdRef.current}`,
          role: 'assistant',
          content: 'Sorry, the assistant is temporarily unavailable. Please try again shortly.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const latestSuggestions =
    messages.length > 0 ? messages[messages.length - 1].suggestions || [] : [];

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Kshetra Assistant chat"
          className="h-14 w-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <MessageCircle className="w-6 h-6" aria-hidden="true" />
        </button>
      ) : (
        <section
          aria-label={t('chatbot.title')}
          className="w-[calc(100vw-2.5rem)] sm:w-96 h-[min(480px,calc(100dvh-6rem))] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-modal flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-emerald-600 text-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold">{t('chatbot.title')}</h2>
                <p className="text-[11px] text-emerald-100">Online</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Minimize assistant"
              className="p-2 rounded-lg hover:bg-white/15 min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${
                  msg.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-tr-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {Array.isArray(latestSuggestions) && latestSuggestions.length > 0 && (
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
              {latestSuggestions.slice(0, 2).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="text-xs px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 truncate max-w-full"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={t('chatbot.placeholder')}
              aria-label="Chat message"
              autoComplete="off"
              className="input flex-1 !py-2"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              aria-label="Send message"
              className="btn-primary !px-3 !py-2.5 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
