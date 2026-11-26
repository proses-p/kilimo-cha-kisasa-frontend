import { useEffect, useRef, useState } from "react";
import { Bot, Leaf, Send, Sparkles } from "lucide-react";
import api from "../../api/axios";
import "./AIChat.css";

const quickQuestions = [
    "Ni mbolea gani nzuri kwa mahindi?",
    "Majani ya mahindi kuwa njano husababishwa na nini?",
    "Ninawezaje kuzuia wadudu kwenye nyanya?",
    "Ni wakati gani mzuri wa kupanda mahindi?",
];

export default function AIChat() {
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, loading]);

    useEffect(() => {
        const focusTimer = window.setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
        return () => window.clearTimeout(focusTimer);
    }, []);

    const sendMessage = async (text = message) => {
        const cleanMessage = text.trim();

        if (!cleanMessage || loading) {
            return;
        }

        setMessages((prev) => [
            ...prev,
            {
                id: Date.now(),
                role: "user",
                content: cleanMessage,
            },
        ]);

        setMessage("");
        setLoading(true);

        try {
            const response = await api.post("/ask-ai", {
                message: cleanMessage,
            });

            const reply = response.data?.reply;

            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 1,
                    role: "assistant",
                    content:
                        reply ||
                        "Samahani, sijapata jibu kwa sasa.",
                },
            ]);
        } catch (error) {
            console.error("AI Error:", error);

            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 1,
                    role: "assistant",
                    content:
                        "Samahani, kuna tatizo la kuwasiliana na AI. Tafadhali jaribu tena.",
                    error: true,
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        sendMessage();
    };

    const showWelcome = messages.length === 0;

    return (
        <section className="ai-chat-page" aria-label="Kilimo Smart AI assistant">
            <header className="ai-chat-header">
                <div className="ai-chat-brand">
                    <div className="ai-chat-brand-icon"><Bot size={22} aria-hidden="true" /></div>
                    <div><h1 className="ai-chat-title">Kilimo Smart AI</h1><div className="ai-chat-status">Msaidizi wa kilimo</div></div>
                </div>
                <Sparkles className="ai-chat-header-sparkle" size={20} aria-hidden="true" />
            </header>

            <div className="ai-chat-messages">
                {showWelcome && <div className="ai-chat-welcome">
                    <div className="ai-chat-welcome-icon"><Leaf size={28} /></div>
                    <h2>Karibu Kilimo Smart AI</h2>
                    <p>Uliza swali lolote kuhusu kilimo, mazao, mbolea, magonjwa au wadudu.</p>
                    <div className="ai-chat-suggestions">
                        {quickQuestions.map((question) => <button className="ai-chat-suggestion" type="button" key={question} onClick={() => sendMessage(question)}>{question}</button>)}
                    </div>
                </div>}

                {messages.map((item) => <div className={`ai-chat-message ${item.role}`} key={item.id}>
                    <div className="ai-chat-bubble">
                        {item.role === "assistant" && <div className="ai-chat-assistant-label"><Bot size={13} /> Kilimo Smart AI</div>}
                        {item.content}
                    </div>
                </div>)}
                {loading && <div className="ai-chat-message"><div className="ai-chat-bubble ai-chat-typing"><span /><span /><span /></div></div>}
                <div ref={messagesEndRef} />
            </div>

            <footer className="ai-chat-composer">
                <form className="ai-chat-form" onSubmit={handleSubmit}>
                    <input ref={inputRef} className="ai-chat-input" value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={handleKeyDown} disabled={loading} placeholder={loading ? "AI anajibu..." : "Andika swali..."} aria-label="Andika swali kwa AI" />
                    <button className="ai-chat-send" type="submit" disabled={!message.trim() || loading} aria-label="Tuma ujumbe"><Send size={17} /></button>
                </form>
                <p className="ai-chat-disclaimer">Majibu ya AI yanahitaji uthibitisho wa mtaalamu.</p>
            </footer>
        </section>
    );
}
