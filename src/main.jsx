import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const Icon = ({ name, size = 20, strokeWidth = 1.8 }) => {
  const icons = {
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
    panel: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    share: <><circle cx="18" cy="5" r="2" /><circle cx="6" cy="12" r="2" /><circle cx="18" cy="19" r="2" /><path d="m8 11 8-5M8 13l8 5" /></>,
    dots: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
    mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V5H6.5A2.5 2.5 0 0 0 4 7.5Z" /><path d="M4 7.5v12" /></>,
    chevron: <><path d="m8 10 4 4 4-4" /></>,
    attachment: <><path d="m20.5 11.5-8.9 8.9a6 6 0 0 1-8.5-8.5l9.6-9.6a4 4 0 0 1 5.7 5.7l-9.6 9.6a2 2 0 1 1-2.8-2.8l8.9-8.9" /></>,
    tune: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
    up: <><path d="m6 15 6-6 6 6" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      {icons[name]}
    </svg>
  );
};

const conversations = [
  { title: "Daily activity suggestions", active: true },
  { title: "Recipe ideas for dinner" },
  { title: "Python async patterns" },
];

function Sidebar({ open, onClose }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-top">
        <button className="icon-button panel-button" onClick={onClose} aria-label="Close sidebar">
          <Icon name="panel" size={21} />
        </button>
        <div className="sidebar-actions">
          <button className="icon-button" aria-label="Search chats"><Icon name="search" size={19} /></button>
          <button className="icon-button" aria-label="New chat"><Icon name="edit" size={19} /></button>
        </div>
      </div>

      <nav className="conversation-list">
        <div className="nav-item new-chat"><Icon name="plus" size={20} /><span>New chat</span></div>
        <div className="nav-item"><Icon name="search" size={20} /><span>Search chats</span></div>
        <div className="nav-section-title">Today</div>
        {conversations.map((chat) => (
          <div className={`chat-link ${chat.active ? "active" : ""}`} key={chat.title}>
            <span>{chat.title}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="upgrade">
          <div className="upgrade-icon"><Icon name="plus" size={15} /></div>
          <div>
            <strong>Upgrade plan</strong>
            <span>More access to the best models</span>
          </div>
        </div>
        <button className="profile">
          <span className="avatar">A</span>
          <span>Adriano Gomes</span>
        </button>
      </div>
    </aside>
  );
}

function Composer({ onSend }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [value]);

  const submit = () => {
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue("");
  };

  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Ask anything"
          rows={1}
        />
        <div className="composer-actions">
          <div className="left-actions">
            <button className="icon-button plus-button" aria-label="Add attachment"><Icon name="plus" size={21} /></button>
          </div>
          <div className="right-actions">
            <button className="icon-button" aria-label="Voice mode"><Icon name="mic" size={19} /></button>
            <button
              className={`send-button ${value.trim() ? "active" : ""}`}
              onClick={submit}
              aria-label="Send message"
            >
              <Icon name="up" size={20} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
      <p className="disclaimer">ChatGPT can make mistakes. Check important info.</p>
    </div>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messages, setMessages] = useState([]);

  const sendMessage = (text) => {
    setMessages((current) => [
      ...current,
      { role: "user", text },
      {
        role: "assistant",
        text: "I’m here and ready to help. What would you like to work on?",
      },
    ]);
  };

  return (
    <div className="app">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-panel" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
              <Icon name="panel" size={21} />
            </button>
            <button className="model-button">ChatGPT <Icon name="chevron" size={16} /></button>
          </div>
          <div className="topbar-actions">
            <button className="icon-button share-button" aria-label="Share chat"><Icon name="share" size={19} /></button>
            <button className="icon-button" aria-label="More options"><Icon name="dots" size={20} /></button>
          </div>
        </header>

        <section className={`chat-area ${messages.length ? "has-messages" : ""}`}>
          {messages.length === 0 ? (
            <div className="welcome">
              <h1>What can I help with?</h1>
              <div className="suggestions">
                <button><Icon name="attachment" size={17} /><span>Analyze images</span></button>
                <button><Icon name="globe" size={17} /><span>Summarize text</span></button>
                <button><Icon name="book" size={17} /><span>Help me write</span></button>
                <button><Icon name="tune" size={17} /><span>More</span></button>
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message, index) => (
                <div className={`message ${message.role}`} key={index}>
                  {message.role === "assistant" && <div className="assistant-mark"><span /></div>}
                  <p>{message.text}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <Composer onSend={sendMessage} />
      </main>

      {sidebarOpen && <button className="overlay" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" />}
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
