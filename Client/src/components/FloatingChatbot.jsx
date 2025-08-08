import { useState, useEffect, useRef, useCallback } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { toast } from "sonner";
import ChatMarkdownRenderer from "./ChatMarkdownRenderer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

const FloatingChatbot = () => {
  const { user } = useSelector((store) => store.auth);
  const { courseId } = useParams();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("unknown"); // unknown, connected, disconnected
  const [isLoadingFromCache, setIsLoadingFromCache] = useState(false);
  const [refLinksDialogOpen, setRefLinksDialogOpen] = useState(false);
  const [selectedRefLinks, setSelectedRefLinks] = useState([]);
  const [feedbackStates, setFeedbackStates] = useState({});
  const hasShownRestoreToast = useRef(false);
  const messagesEndRef = useRef(null);

  // Check if user is student and in a course
  const shouldShowChatbot = user?.role === "student" && courseId;

  // Generate cache key for this user and course
  const getCacheKey = useCallback(
    () => `chatbot_${user?._id}_${courseId}`,
    [user?._id, courseId]
  );

  // Load chat data from localStorage on component mount
  useEffect(() => {
    if (
      shouldShowChatbot &&
      user?._id &&
      courseId &&
      !hasShownRestoreToast.current
    ) {
      setIsLoadingFromCache(true);

      // Clean up old cache first
      const keys = Object.keys(localStorage);
      const chatbotKeys = keys.filter((key) => key.startsWith("chatbot_"));
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      chatbotKeys.forEach((key) => {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          if (data.timestamp && new Date(data.timestamp) < sevenDaysAgo) {
            localStorage.removeItem(key);
          }
        } catch {
          // Remove corrupted data
          localStorage.removeItem(key);
        }
      });

      const cacheKey = `chatbot_${user._id}_${courseId}`;
      const cachedData = localStorage.getItem(cacheKey);

      console.log("Loading cache for key:", cacheKey);
      console.log("Cached data exists:", !!cachedData);

      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          console.log("Parsed cached data:", parsedData);

          // Only restore if there are actual messages
          if (parsedData.messages && parsedData.messages.length > 0) {
            console.log("Restoring", parsedData.messages.length, "messages");
            setMessages(parsedData.messages);
            setSessionId(parsedData.sessionId || null);
            setHasWelcomed(parsedData.hasWelcomed || false);
            setConnectionStatus(parsedData.connectionStatus || "unknown");

            // Show toast notification only once
            toast.success("Previous chat conversation restored!");
            hasShownRestoreToast.current = true;
          } else {
            console.log("No messages to restore");
          }
        } catch (error) {
          console.error("Error parsing cached chat data:", error);
        }
      }

      setIsLoadingFromCache(false);
    }
  }, [shouldShowChatbot, user?._id, courseId]);

  // Reset toast flag when user or course changes
  useEffect(() => {
    hasShownRestoreToast.current = false;
  }, [user?._id, courseId]);

  // Save chat data to localStorage whenever it changes
  useEffect(() => {
    if (shouldShowChatbot && user?._id && courseId && messages.length > 0) {
      const cacheKey = getCacheKey();
      const dataToCache = {
        messages,
        sessionId,
        hasWelcomed,
        connectionStatus,
        timestamp: new Date().toISOString(),
      };

      console.log("Saving to cache:", cacheKey, dataToCache);
      localStorage.setItem(cacheKey, JSON.stringify(dataToCache));
    }
  }, [
    messages,
    sessionId,
    hasWelcomed,
    connectionStatus,
    shouldShowChatbot,
    user?._id,
    courseId,
    getCacheKey,
  ]);

  // Add welcome message when chat is opened for the first time
  useEffect(() => {
    if (
      isOpen &&
      !hasWelcomed &&
      messages.length === 0 &&
      !isLoadingFromCache
    ) {
      // Add a small delay to ensure cache loading is complete
      const timer = setTimeout(() => {
        // Double check that messages are still empty after cache loading
        // and that hasWelcomed is still false (hasn't been set by clearChat)
        if (messages.length === 0 && !hasWelcomed) {
          const welcomeMessage = {
            id: Date.now(),
            text: "**Hello! I'm your course assistant.** 🤖\n\nI can help you with:\n- Questions about this course\n- Explaining concepts\n- Providing study guidance\n\nWhat would you like to know?",
            sender: "bot",
            timestamp: new Date().toISOString(),
            isWelcome: true,
          };
          setMessages([welcomeMessage]);
          setHasWelcomed(true);
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isOpen, hasWelcomed, messages.length, isLoadingFromCache]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const currentMessage = inputMessage;
    setInputMessage("");
    setIsLoading(true);

    try {
      const payload = {
        message: currentMessage,
        user_id: user._id,
        ...(sessionId && { session_id: sessionId }),
      };

      const response = await fetch("/ai-api/api/v1/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Store session ID for future messages
      if (data.session_id) {
        setSessionId(data.session_id);
      }

      const botMessage = {
        id: Date.now() + 1,
        text: data.message,
        sender: "bot",
        timestamp: data.timestamp,
        confidence: data.confidence,
        topics: data.topics || [],
        studyLinks: data.study_links || [],
        isGraphicDesignRelated: data.is_graphic_design_related,
        responseType: data.response_type,
        refLinks: data.ref_links || [],
      };

      setMessages((prev) => [...prev, botMessage]);
      setConnectionStatus("connected");
    } catch (error) {
      console.error("Error sending message:", error);
      setConnectionStatus("disconnected");

      let errorText =
        "Sorry, I'm having trouble connecting right now. Please try again later.";

      if (error.message.includes("Failed to fetch")) {
        errorText =
          "Unable to connect to the AI service. Please make sure the AI chatbot server is running on http://localhost:8000";
      } else if (error.message.includes("500")) {
        errorText =
          "The AI service is experiencing issues. Please try again in a moment.";
      } else if (error.message.includes("404")) {
        errorText =
          "The AI service endpoint is not available. Please check the server configuration.";
      }

      toast.error("Failed to send message. Please try again.");

      const errorMessage = {
        id: Date.now() + 1,
        text: errorText,
        sender: "bot",
        timestamp: new Date().toISOString(),
        isError: true,
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setSessionId(null);
    setHasWelcomed(false);
    setConnectionStatus("unknown");
    setIsLoadingFromCache(false);
    setFeedbackStates({});
    hasShownRestoreToast.current = false; // Reset toast flag

    // Clear cached data
    if (shouldShowChatbot && user?._id && courseId) {
      const cacheKey = getCacheKey();
      localStorage.removeItem(cacheKey);
    }

    // If chat is open, immediately show welcome message to avoid flicker
    if (isOpen) {
      const welcomeMessage = {
        id: Date.now(),
        text: "**Hello! I'm your course assistant.** 🤖\n\nI can help you with:\n- Questions about this course\n- Explaining concepts\n- Providing study guidance\n\nWhat would you like to know?",
        sender: "bot",
        timestamp: new Date().toISOString(),
        isWelcome: true,
      };
      setMessages([welcomeMessage]);
      setHasWelcomed(true);
    }
  };

  const submitFeedback = async (message, feedbackType, userMessageText) => {
    try {
      const payload = {
        userId: user._id,
        courseId,
        sessionId: sessionId || "no_session",
        messageId: message.id.toString(),
        messageText: message.text,
        feedbackType,
        userMessage: userMessageText,
        confidence: message.confidence,
        topics: message.topics || [],
        responseType: message.responseType,
        isGraphicDesignRelated: message.isGraphicDesignRelated,
        additionalData: {
          refLinks: message.refLinks || [],
          studyLinks: message.studyLinks || [],
        },
      };

      const response = await fetch("/api/v1/feedback/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Update feedback state
      setFeedbackStates((prev) => ({
        ...prev,
        [message.id]: feedbackType,
      }));

      toast.success(
        `Feedback submitted: ${feedbackType === "thumbs_up" ? "Helpful" : "Not helpful"}`
      );

      return data;
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast.error("Failed to submit feedback. Please try again.");
    }
  };

  // Export chat data for backup
  const exportChatData = () => {
    const cacheKey = getCacheKey();
    const cachedData = localStorage.getItem(cacheKey);
    if (cachedData) {
      const blob = new Blob([cachedData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chatbot_${courseId}_${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Chat data exported successfully!");
    } else {
      toast.error("No chat data to export");
    }
  };

  if (!shouldShowChatbot) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 bg-white rounded-lg shadow-xl border border-gray-200 w-80 h-96 flex flex-col">
          {/* Header */}
          <div className="bg-blue-600 text-white p-4 rounded-t-lg flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <h3 className="font-semibold">Course Assistant</h3>
              {connectionStatus === "connected" && (
                <div
                  className="w-2 h-2 bg-green-400 rounded-full"
                  title="Connected to AI service"
                />
              )}
              {connectionStatus === "disconnected" && (
                <div
                  className="w-2 h-2 bg-red-400 rounded-full"
                  title="Disconnected from AI service"
                />
              )}
              {isLoadingFromCache && (
                <div
                  className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"
                  title="Loading from cache"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={exportChatData}
                className="text-blue-200 hover:text-white p-1 rounded"
                title="Export chat data"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </button>
              <button
                onClick={clearChat}
                className="text-blue-200 hover:text-white p-1 rounded"
                title="Clear chat"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 py-4">
                <Bot className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Hi! I&apos;m your course assistant.</p>
                <p className="text-xs mb-4">
                  Ask me anything about this course!
                </p>
                <div className="space-y-2">
                  <button
                    onClick={() =>
                      setInputMessage("What is this course about?")
                    }
                    className="block w-full text-left px-3 py-2 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    💡 What is this course about?
                  </button>
                  <button
                    onClick={() =>
                      setInputMessage("What will I learn in this course?")
                    }
                    className="block w-full text-left px-3 py-2 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    🎯 What will I learn?
                  </button>
                  <button
                    onClick={() =>
                      setInputMessage(
                        "How can I get the most out of this course?"
                      )
                    }
                    className="block w-full text-left px-3 py-2 text-xs bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors"
                  >
                    📚 Study tips
                  </button>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs px-3 py-2 rounded-lg ${
                    message.sender === "user"
                      ? "bg-blue-600 text-white"
                      : message.isError
                        ? "bg-red-50 text-red-800 border border-red-200"
                        : "bg-gray-100 text-gray-800"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {message.sender === "bot" && (
                      <Bot className="w-4 h-4 mt-1 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      {message.sender === "bot" ? (
                        <ChatMarkdownRenderer
                          content={message.text}
                          isError={message.isError}
                        />
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">
                          {message.text}
                        </p>
                      )}
                      {message.topics && message.topics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {message.topics.map((topic, index) => (
                            <span
                              key={index}
                              className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded-full"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                      {message.studyLinks && message.studyLinks.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {message.studyLinks.map((link, index) => (
                            <a
                              key={index}
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:underline block"
                            >
                              📚 Study Resource {index + 1}
                            </a>
                          ))}
                        </div>
                      )}
                      {message.refLinks && message.refLinks.length > 0 && (
                        <div className="mt-2">
                          <button
                            onClick={() => {
                              setSelectedRefLinks(message.refLinks);
                              setRefLinksDialogOpen(true);
                            }}
                            className="text-xs px-2 py-1 bg-orange-100 text-orange-800 rounded-full hover:bg-orange-200 transition-colors flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            View Reference Links ({message.refLinks.length})
                          </button>
                        </div>
                      )}
                      {message.sender === "bot" &&
                        !message.isWelcome &&
                        !message.isError && (
                          <div className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-2">
                            <span className="text-xs text-gray-500">
                              Was this helpful?
                            </span>
                            <button
                              onClick={() => {
                                const userMsg = messages.find(
                                  (m) =>
                                    m.id < message.id && m.sender === "user"
                                );
                                submitFeedback(
                                  message,
                                  "thumbs_up",
                                  userMsg?.text || ""
                                );
                              }}
                              className={`p-1 rounded-full transition-colors ${
                                feedbackStates[message.id] === "thumbs_up"
                                  ? "bg-green-100 text-green-600"
                                  : "hover:bg-gray-200 text-gray-400"
                              }`}
                              disabled={feedbackStates[message.id]}
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => {
                                const userMsg = messages.find(
                                  (m) =>
                                    m.id < message.id && m.sender === "user"
                                );
                                submitFeedback(
                                  message,
                                  "thumbs_down",
                                  userMsg?.text || ""
                                );
                              }}
                              className={`p-1 rounded-full transition-colors ${
                                feedbackStates[message.id] === "thumbs_down"
                                  ? "bg-red-100 text-red-600"
                                  : "hover:bg-gray-200 text-gray-400"
                              }`}
                              disabled={feedbackStates[message.id]}
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </button>
                            {feedbackStates[message.id] && (
                              <span className="text-xs text-gray-500 ml-1">
                                Thank you for your feedback!
                              </span>
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4" />
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about this course..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !inputMessage.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reference Links Dialog */}
      <Dialog open={refLinksDialogOpen} onOpenChange={setRefLinksDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Reference Links</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {selectedRefLinks.map((link, index) => (
              <div
                key={index}
                className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
              >
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline font-medium flex items-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  {link.title}
                </a>
                {link.description && (
                  <p className="text-sm text-gray-600 mt-2">
                    {link.description}
                  </p>
                )}
                {link.difficulty && (
                  <span className="inline-block mt-2 text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                    Difficulty: {link.difficulty}
                  </span>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat Bubble */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-200 hover:scale-105"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>
    </div>
  );
};

export default FloatingChatbot;
