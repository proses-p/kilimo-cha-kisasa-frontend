import { useEffect, useRef, useState } from "react";
import { Bot, Camera, Clock3, ImagePlus, Leaf, Menu, Plus, Send, Sparkles, Trash2, X } from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../context/useAuth";
import "./AIChat.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DEFAULT_IMAGE_PROMPT = "Chunguza picha hii ya mmea kwa kina";
const diagnosisHeadings = [
    { key: "plant", title: "Aina ya Mmea (Plant Identification)", matches: ["aina ya mmea", "plant identification"] },
    { key: "health", title: "Hali ya Afya / Ugonjwa Uliogunduliwa", matches: ["hali ya afya", "ugonjwa uliogunduliwa", "health status", "disease or pest"] },
    { key: "symptoms", title: "Dalili Zinazoonekana (Observed Symptoms)", matches: ["dalili zinazoonekana", "observed symptoms"] },
    { key: "treatment", title: "Matibabu na Udhibiti (Treatment & Control Options)", matches: ["matibabu na udhibiti", "treatment", "control options"] },
    { key: "prevention", title: "Jinsi ya Kuepuka Ugonjwa Huu (Prevention & Agronomic Advice)", matches: ["jinsi ya kuepuka", "prevention", "agronomic advice"] },
];

const quickQuestions = [
    "Ni mbolea gani nzuri kwa mahindi?",
    "Majani ya mahindi kuwa njano husababishwa na nini?",
    "Ninawezaje kuzuia wadudu kwenye nyanya?",
    "Ni wakati gani mzuri wa kupanda mahindi?",
];

function readChatHistory(storageKey) {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        return Array.isArray(saved)
            ? saved.filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages))
                .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            : [];
    } catch (error) {
        console.error("Could not read saved AI chat history:", error);
        return [];
    }
}

function makeChatTitle(messages) {
    const firstUserMessage = messages.find((item) => item.role === "user");
    const title = firstUserMessage?.content?.trim() || (firstUserMessage?.image ? "Mazungumzo ya picha" : "Mazungumzo mapya");
    return title.length > 54 ? `${title.slice(0, 51).trimEnd()}...` : title;
}

function formatChatDate(date) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";
    return parsedDate.toLocaleString("sw-TZ", { dateStyle: "medium", timeStyle: "short" });
}

async function createHistoryThumbnail(file) {
    const bitmap = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Cannot create image thumbnail.");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.62);
    } finally {
        bitmap.close();
    }
}

function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Picha haikuweza kubanwa. Tafadhali chagua picha nyingine."));
        }, type, quality);
    });
}

async function prepareImage(file) {
    if (!IMAGE_TYPES.includes(file.type)) {
        throw new Error("Tafadhali tumia picha ya JPEG, PNG au WebP.");
    }

    if (file.size <= 1024 * 1024) return file;

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
        const maxDimension = 1800;
        let scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));

        for (let attempt = 0; attempt < 5; attempt += 1) {
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Kifaa hiki hakiwezi kuandaa picha.");
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

            for (const quality of [0.82, 0.68, 0.54]) {
                const blob = await canvasBlob(canvas, "image/jpeg", quality);
                if (blob.size <= MAX_IMAGE_SIZE) {
                    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
                        type: "image/jpeg",
                        lastModified: Date.now(),
                    });
                }
            }

            scale *= 0.75;
        }
    } finally {
        bitmap?.close();
    }

    throw new Error("Picha ni kubwa mno hata baada ya kubanwa. Chagua picha ndogo zaidi ya 5 MB.");
}

function diagnosisSectionFor(line) {
    const normalized = line
        .replace(/^#+\s*/, "")
        .replace(/\*\*/g, "")
        .toLowerCase()
        .trim();
    return diagnosisHeadings.find((section) => section.matches.some((match) => normalized.startsWith(match)))?.key;
}

function AssistantResponse({ content }) {
    const sections = {};
    let activeSection = null;
    let hasSections = false;

    content.split("\n").forEach((line) => {
        const heading = diagnosisSectionFor(line);
        if (heading) {
            activeSection = heading;
            sections[heading] ||= [];
            hasSections = true;
        } else if (activeSection) {
            sections[activeSection].push(line);
        }
    });

    if (!hasSections) return <div className="ai-chat-response-text">{content}</div>;

    return <div className="ai-chat-diagnosis">
        {diagnosisHeadings.filter((section) => sections[section.key]?.join("").trim()).map((section) => (
            <section className="ai-chat-diagnosis-card" key={section.key}>
                <h3>{section.title}</h3>
                <p>{sections[section.key].join("\n").replace(/\*\*/g, "").trim()}</p>
            </section>
        ))}
    </div>;
}

export default function AIChat({ onOpenNavigation }) {
    const { user } = useAuth();
    const storageKey = `kilimo-ai-chat-history:${user?.id ?? user?.email ?? "anonymous"}`;
    const [savedChats, setSavedChats] = useState(() => readChatHistory(storageKey));
    const [currentChatId, setCurrentChatId] = useState(() => readChatHistory(storageKey)[0]?.id ?? null);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState(() => readChatHistory(storageKey)[0]?.messages ?? []);
    const [loading, setLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imageError, setImageError] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const [historyOpen, setHistoryOpen] = useState(false);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const cameraInputRef = useRef(null);
    const uploadInputRef = useRef(null);
    const attachmentRef = useRef(null);
    const videoRef = useRef(null);
    const cameraStreamRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    useEffect(() => {
        const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 100);
        return () => window.clearTimeout(focusTimer);
    }, []);

    useEffect(() => {
        if (!menuOpen) return undefined;
        const closeOnOutsideClick = (event) => {
            if (!attachmentRef.current?.contains(event.target)) setMenuOpen(false);
        };
        const closeOnEscape = (event) => {
            if (event.key === "Escape") setMenuOpen(false);
        };
        document.addEventListener("pointerdown", closeOnOutsideClick);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsideClick);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [menuOpen]);

    useEffect(() => {
        if (!selectedImage?.preview) return undefined;
        return () => URL.revokeObjectURL(selectedImage.preview);
    }, [selectedImage]);

    const persistChat = (chatId, chatMessages) => {
        const updatedAt = new Date().toISOString();
        const updatedChat = {
            id: chatId,
            title: makeChatTitle(chatMessages),
            updatedAt,
            messages: chatMessages,
        };
        setSavedChats((previous) => [
            updatedChat,
            ...previous.filter((chat) => chat.id !== chatId),
        ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
    };

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(savedChats));
        } catch (error) {
            console.error("Could not save AI chat history:", error);
        }
    }, [savedChats, storageKey]);

    useEffect(() => {
        if (!cameraOpen) return undefined;
        let cancelled = false;

        const startCamera = async () => {
            try {
                if (!navigator.mediaDevices?.getUserMedia) {
                    throw new Error("Kamera ya moja kwa moja haipatikani kwenye kivinjari hiki.");
                }
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: "environment" } },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }
                cameraStreamRef.current = stream;
                if (videoRef.current) videoRef.current.srcObject = stream;
            } catch (error) {
                if (!cancelled) {
                    setCameraError(error instanceof Error ? error.message : "Imeshindikana kufungua kamera.");
                }
            }
        };

        startCamera();
        return () => {
            cancelled = true;
            cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
            cameraStreamRef.current = null;
        };
    }, [cameraOpen]);

    useEffect(() => {
        if (!cameraOpen) return undefined;
        const closeOnEscape = (event) => {
            if (event.key === "Escape") setCameraOpen(false);
        };
        document.addEventListener("keydown", closeOnEscape);
        return () => document.removeEventListener("keydown", closeOnEscape);
    }, [cameraOpen]);

    const chooseImage = async (file) => {
        if (!file) return;
        setImageError("");
        try {
            const prepared = await prepareImage(file);
            if (prepared.size > MAX_IMAGE_SIZE) {
                throw new Error("Ukubwa wa picha haupaswi kuzidi 5 MB.");
            }
            setSelectedImage({
                file: prepared,
                preview: URL.createObjectURL(prepared),
            });
        } catch (error) {
            setImageError(error instanceof Error ? error.message : "Imeshindikana kuandaa picha.");
        }
    };

    const openCamera = () => {
        setMenuOpen(false);
        setCameraError("");
        const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
        if (isMobile) {
            cameraInputRef.current?.click();
        } else {
            setCameraOpen(true);
        }
    };

    const captureCameraImage = async () => {
        const video = videoRef.current;
        if (!video?.videoWidth || !video?.videoHeight) {
            setCameraError("Subiri kamera iwashe kisha jaribu tena.");
            return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        try {
            const blob = await canvasBlob(canvas, "image/jpeg", 0.86);
            await chooseImage(new File([blob], "picha-ya-mmea.jpg", { type: "image/jpeg" }));
            setCameraOpen(false);
        } catch (error) {
            setCameraError(error instanceof Error ? error.message : "Imeshindikana kupiga picha.");
        }
    };

    const startNewChat = () => {
        if (loading) return;
        setCurrentChatId(null);
        setMessages([]);
        setMessage("");
        setSelectedImage(null);
        setImageError("");
        setHistoryOpen(false);
        inputRef.current?.focus();
    };

    const openSavedChat = (chat) => {
        if (loading) return;
        setCurrentChatId(chat.id);
        setMessages(chat.messages);
        setSelectedImage(null);
        setImageError("");
        setMessage("");
        setHistoryOpen(false);
    };

    const deleteSavedChat = (chatId) => {
        setSavedChats((previous) => previous.filter((chat) => chat.id !== chatId));
        if (currentChatId === chatId) {
            setCurrentChatId(null);
            setMessages([]);
            setMessage("");
            setSelectedImage(null);
        }
    };

    const sendMessage = async (text = message) => {
        const cleanMessage = text.trim();
        if ((!cleanMessage && !selectedImage) || loading) return;

        const outgoingImage = selectedImage;
        const outgoingMessage = cleanMessage || DEFAULT_IMAGE_PROMPT;
        const chatId = currentChatId || crypto.randomUUID();
        let messageImage;
        setLoading(true);
        if (outgoingImage) {
            try {
                messageImage = await createHistoryThumbnail(outgoingImage.file);
            } catch (error) {
                console.error("Could not create persistent AI chat image thumbnail:", error);
            }
        }
        if (!currentChatId) setCurrentChatId(chatId);
        const userMessage = {
            id: crypto.randomUUID(),
            role: "user",
            content: outgoingMessage,
            image: messageImage,
        };
        let conversationMessages = [...messages, userMessage];
        setMessages(conversationMessages);
        persistChat(chatId, conversationMessages);
        setMessage("");
        setSelectedImage(null);
        setImageError("");

        try {
            let response;
            if (outgoingImage) {
                const formData = new FormData();
                formData.append("message", outgoingMessage);
                formData.append("image", outgoingImage.file);
                response = await api.post("/ask-ai", formData);
            } else {
                response = await api.post("/ask-ai", { message: cleanMessage });
            }

            const responseBody = response.data || {};
            if (responseBody.success === false) {
                throw new Error(responseBody.message || "Gemini request failed.");
            }
            const reply = responseBody.reply ?? responseBody.response ?? responseBody.message;
            if (typeof reply !== "string" || !reply.trim()) {
                throw new Error("Backend returned no AI response.");
            }

            conversationMessages = [...conversationMessages, {
                id: crypto.randomUUID(),
                role: "assistant",
                content: reply,
            }];
            setMessages(conversationMessages);
            persistChat(chatId, conversationMessages);
        } catch (error) {
            const backendMessage = String(error.response?.data?.message
                || error.response?.data?.error
                || error.message
                || "Unknown AI request error.");
            console.error("AI request failed:", backendMessage, error.response?.data);
            const isMissingApiKey = /GEMINI_API_KEY|API key is not configured/i.test(backendMessage);
            const isNetworkError = error.isAxiosError && !error.response;
            conversationMessages = [...conversationMessages, {
                id: crypto.randomUUID(),
                role: "assistant",
                content: isMissingApiKey
                    ? "Huduma ya AI haijasanidiwa. Tafadhali wasiliana na msimamizi wa mfumo."
                    : isNetworkError
                        ? "Imeshindikana kuwasiliana na seva ya AI. Hakikisha intaneti ipo kisha ujaribu tena."
                        : `AI imeshindwa kujibu: ${backendMessage}`,
                error: true,
            }];
            setMessages(conversationMessages);
            persistChat(chatId, conversationMessages);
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
    const canSend = Boolean(message.trim() || selectedImage) && !loading;

    return (
        <section className="ai-chat-page" aria-label="Kilimo Smart AI assistant">
            <header className="ai-chat-header">
                <div className="ai-chat-brand">
                    <button className="ai-chat-brand-icon" type="button" onClick={() => setHistoryOpen((open) => !open)} aria-label="Fungua historia ya mazungumzo" title="Historia ya mazungumzo" aria-expanded={historyOpen}>
                        <Bot size={21} aria-hidden="true" />
                    </button>
                    <div><h1 className="ai-chat-title">PPM</h1><div className="ai-chat-status">Msaidizi wa kilimo</div></div>
                </div>
                <div className="ai-chat-header-actions">
                    <Sparkles className="ai-chat-header-sparkle" size={18} aria-hidden="true" />
                    <button className="ai-chat-mobile-nav" type="button" onClick={onOpenNavigation} aria-label="Fungua menyu kuu"><Menu size={20} /></button>
                </div>
            </header>

            <div className="ai-chat-workspace">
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
                        {item.image && <img className="ai-chat-message-image" src={item.image} alt="Picha ya mmea iliyotumwa" />}
                        {item.role === "assistant" ? <AssistantResponse content={item.content} /> : item.content}
                    </div>
                </div>)}
                {loading && <div className="ai-chat-message"><div className="ai-chat-bubble ai-chat-typing"><span /><span /><span /></div></div>}
                <div ref={messagesEndRef} />
            </div>
            {historyOpen && <div className="ai-chat-history-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryOpen(false); }}>
                <aside className="ai-chat-history" aria-label="Historia ya mazungumzo">
                    <div className="ai-chat-history-header"><div><p>MAZUNGUMZO YAKO</p><h2>Historia</h2></div><button type="button" onClick={() => setHistoryOpen(false)} aria-label="Funga historia"><X size={19} /></button></div>
                    <button className="ai-chat-new-conversation" type="button" onClick={startNewChat} disabled={loading}><Plus size={17} /> Mazungumzo Mapya</button>
                    <div className="ai-chat-history-list">
                        {savedChats.length === 0
                            ? <div className="ai-chat-history-empty"><Clock3 size={22} /><span>Mazungumzo yako yaliyohifadhiwa yataonekana hapa.</span></div>
                            : savedChats.map((chat) => <div className={`ai-chat-history-item${chat.id === currentChatId ? " active" : ""}`} key={chat.id}>
                                <button type="button" className="ai-chat-history-open" onClick={() => openSavedChat(chat)} disabled={loading}>
                                    {chat.messages.find((item) => item.image)?.image && <img src={chat.messages.find((item) => item.image).image} alt="" />}
                                    <span><strong>{chat.title || "Mazungumzo mapya"}</strong><small>{formatChatDate(chat.updatedAt)}</small></span>
                                </button>
                                <button className="ai-chat-history-delete" type="button" onClick={() => deleteSavedChat(chat.id)} disabled={loading} aria-label={`Futa mazungumzo: ${chat.title}`} title="Futa mazungumzo"><Trash2 size={15} /></button>
                            </div>)}
                    </div>
                </aside>
            </div>}
            </div>

            <footer className="ai-chat-composer">
                {selectedImage && <div className="ai-chat-preview">
                    <img src={selectedImage.preview} alt="Hakiki picha ya mmea" />
                    <div className="ai-chat-preview-info"><strong>Picha tayari</strong><span>{(selectedImage.file.size / 1024 / 1024).toFixed(1)} MB · {selectedImage.file.name}</span></div>
                    <button className="ai-chat-remove-image" type="button" onClick={() => setSelectedImage(null)} aria-label="Ondoa picha"><X size={16} /></button>
                </div>}
                {imageError && <p className="ai-chat-image-error" role="alert">{imageError}</p>}
                <form className="ai-chat-form" onSubmit={handleSubmit}>
                    <div className="ai-chat-attachment" ref={attachmentRef}>
                        <button className="ai-chat-attach-button" type="button" aria-label="Ongeza picha" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} disabled={loading}>
                            <Plus size={19} aria-hidden="true" />
                        </button>
                        {menuOpen && <div className="ai-chat-attach-menu" role="menu" aria-label="Chagua jinsi ya kuongeza picha">
                            <button type="button" role="menuitem" onClick={openCamera}><Camera size={17} />Piga Picha (Camera)</button>
                            <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); uploadInputRef.current?.click(); }}><ImagePlus size={17} />Pakia Picha (Upload Image)</button>
                        </div>}
                    </div>
                    <input ref={cameraInputRef} className="ai-chat-file-input" type="file" accept="image/*" capture="environment" onChange={(event) => { chooseImage(event.target.files?.[0]); event.target.value = ""; }} aria-label="Piga picha ya mmea" />
                    <input ref={uploadInputRef} className="ai-chat-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { chooseImage(event.target.files?.[0]); event.target.value = ""; }} aria-label="Pakia picha ya mmea" />
                    <input ref={inputRef} className="ai-chat-input" value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={handleKeyDown} disabled={loading} placeholder={loading ? "AI anajibu..." : selectedImage ? "Ongeza maelezo kuhusu picha..." : "Andika swali..."} aria-label="Andika swali kwa AI" />
                    <button className="ai-chat-send" type="submit" disabled={!canSend} aria-label="Tuma ujumbe"><Send size={17} /></button>
                </form>
                <p className="ai-chat-disclaimer">{selectedImage && !message.trim() ? `Ujumbe wa picha pekee: “${DEFAULT_IMAGE_PROMPT}” · ` : ""}Majibu ya AI yanahitaji uthibitisho wa mtaalamu.</p>
            </footer>

            {cameraOpen && <div className="ai-chat-camera-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCameraOpen(false); }}>
                <section className="ai-chat-camera-modal" role="dialog" aria-modal="true" aria-labelledby="ai-camera-title">
                    <div className="ai-chat-camera-header"><div><h2 id="ai-camera-title">Piga picha ya mmea</h2><p>Elekeza kamera kwenye jani, shina au tunda.</p></div><button type="button" onClick={() => setCameraOpen(false)} aria-label="Funga kamera"><X size={20} /></button></div>
                    <video ref={videoRef} autoPlay playsInline muted aria-label="Mwonekano wa kamera" />
                    {cameraError && <p className="ai-chat-camera-error" role="alert">{cameraError}</p>}
                    <div className="ai-chat-camera-actions">
                        {cameraError && <button type="button" className="ai-chat-camera-fallback" onClick={() => { setCameraOpen(false); cameraInputRef.current?.click(); }}>Tumia kifaa cha kupiga picha</button>}
                        <button type="button" className="ai-chat-camera-capture" onClick={captureCameraImage}><Camera size={17} />Piga picha</button>
                    </div>
                </section>
            </div>}
        </section>
    );
}
