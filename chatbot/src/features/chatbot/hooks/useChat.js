// hooks/useChat.js
import { useState, useRef, useEffect, useCallback } from "react";
import { sendMessage, getChatHistory, getPersonalizedGreeting, getAcademicCalendarIntro } from "../services/chatServices.js";

const DEFAULT_GREETING = "Hello! 👋 I'm your AI assistant. How can I help you today?";

// Utility function for generating tables
const generateFormattedTable = (config) => {
    try {
        if (config.type === 'multiplication') {
            const { size = 5, startNum = 1, endNum = null } = config;
            const actualEndNum = endNum || startNum + size - 1;

            // Generate header row
            let table = '| × |';
            for (let i = startNum; i <= actualEndNum; i++) {
                table += ` ${i} |`;
            }
            table += '\n|---|';

            // Generate separator row
            for (let i = startNum; i <= actualEndNum; i++) {
                table += '---|';
            }
            table += '\n';

            // Generate multiplication rows
            for (let i = startNum; i <= actualEndNum; i++) {
                table += `| ${i} |`;
                for (let j = startNum; j <= actualEndNum; j++) {
                    table += ` ${i * j} |`;
                }
                table += '\n';
            }
            return table;
        }
        return null;
    } catch (error) {
        console.error("Error generating table:", error);
        return null;
    }
};
const generateLocalId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const useChat = (convoIdFromUrl, options = {}) => {
    const [messages, setMessages] = useState([]);
    const [currentConvoId, setCurrentConvoId] = useState(convoIdFromUrl || null);
    const [conversationStartTime, setConversationStartTime] = useState(null);
    const [modelInfo, setModelInfo] = useState({ id: null, label: null });
    const [userTokenUsage, setUserTokenUsage] = useState({ totalTokensUsed: 0, tokenLimit: 0, remainingTokens: 0 });
    const { initialTopic = null } = options || {};
    const broadcastModelInfo = (info) => {
        setModelInfo(info);
        if (typeof window !== 'undefined') {
            if (info?.label) {
                try {
                    sessionStorage.setItem('aida.activeModelLabel', info.label);
                    sessionStorage.setItem('aida.activeModelId', info.id || '');
                } catch (error) {
                    console.warn('Unable to persist model info to sessionStorage:', error);
                }
            } else {
                try {
                    sessionStorage.removeItem('aida.activeModelLabel');
                    sessionStorage.removeItem('aida.activeModelId');
                } catch (error) {
                    console.warn('Unable to clear model info from sessionStorage:', error);
                }
            }
            try {
                window.dispatchEvent(new CustomEvent('model-info-changed', { detail: info }));
            } catch (error) {
                console.warn('Unable to dispatch model info change event:', error);
            }
        }
    };
    // const [isUploading, setIsUploading] = useState(false);
    // const [fileContent, setFileContent] = useState("");
    // const [uploadedFileName, setUploadedFileName] = useState("");
    const requestInProgress = useRef(false);
    const [isLoading, setIsLoading] = useState(false);
    // const [convoID, setConvoID] = useState("");

    // Function for handling responses
    const handleStreamingResponse = (response) => {
        if (!response) return;

        switch (response.type) {
            case 'message':
                // Immediately add the user's message
                setMessages(prev => [...prev, response.message]);
                break;

            case 'token':
                setMessages(prev => {
                    const newMessages = [...prev];

                    if (!response.fullResponse) {
                        return newMessages;
                    }

                    // Remove any loading messages
                    const messagesWithoutLoading = newMessages.filter(msg => !msg.loading);

                    // Find the last bot message or create a new one
                    const lastBotMessageIndex = messagesWithoutLoading.findLastIndex(msg => msg.sender === 'bot');

                    if (lastBotMessageIndex !== -1 && messagesWithoutLoading[lastBotMessageIndex].text === response.fullResponse) {
                        // If the last bot message exists and has the same content, no need to update
                        return messagesWithoutLoading;
                    }

                    if (lastBotMessageIndex === messagesWithoutLoading.length - 1) {
                        // Update existing bot message
                        messagesWithoutLoading[lastBotMessageIndex].text = response.fullResponse;
                        messagesWithoutLoading[lastBotMessageIndex].visible = true;
                    } else {
                        // Add new bot message
                        messagesWithoutLoading.push({
                            sender: 'bot',
                            text: response.fullResponse,
                            timestamp: new Date(),
                            visible: true,
                            messageId: null,
                            localId: generateLocalId(),
                        });
                    }

                    return messagesWithoutLoading;
                });
                break;

            case 'loading':
                setMessages(prev => {
                    // Remove any existing loading messages
                    const messagesWithoutLoading = prev.filter(msg => !msg.loading);

                    if (response.loading) {
                        // Add new loading message
                        return [...messagesWithoutLoading, {
                            sender: 'bot',
                            loading: true,
                            timestamp: new Date(),
                            messageId: null,
                            localId: generateLocalId(),
                        }];
                    }
                    return messagesWithoutLoading;
                });
                break;

            case 'complete':
                // Debug: Log token usage data
                if (response.data?.tokenUsage) {
                    console.log('✅ Frontend received tokenUsage:', response.data.tokenUsage);
                } else {
                    console.log('⚠️ Frontend: No tokenUsage in response.data:', response.data);
                }
                
                if (response.data?.conversationId) {
                    setCurrentConvoId?.(response.data.conversationId);
                    // setInput(" "); // Clear input after message is complete

                    // Remove loading message when complete and update token usage and cost
                    setMessages(prev => {
                        const messagesWithoutLoading = prev.filter(msg => !msg.loading);
                        // Update the last bot message with token usage and cost if available
                        if (response.data && messagesWithoutLoading.length > 0) {
                            const lastBotMessageIndex = messagesWithoutLoading.findLastIndex(msg => msg.sender === 'bot');
                            if (lastBotMessageIndex !== -1) {
                                console.log('✅ Updating bot message with tokenUsage and cost:', response.data.tokenUsage, response.data.cost);
                                const updatedMessages = [...messagesWithoutLoading];
                                const updateData = {};
                                if (response.data.tokenUsage) {
                                    updateData.tokenUsage = response.data.tokenUsage;
                                }
                                // Update user token usage if provided
                                if (response.data.userTokenUsage) {
                                    setUserTokenUsage(response.data.userTokenUsage);
                                }
                                updatedMessages[lastBotMessageIndex] = {
                                    ...updatedMessages[lastBotMessageIndex],
                                    ...updateData
                                };
                                return updatedMessages;
                            } else {
                                console.log('⚠️ No bot message found to update with tokenUsage');
                            }
                        } else {
                            console.log('⚠️ No tokenUsage or cost to add or no messages available');
                        }
                        return messagesWithoutLoading;
                    });
                }
                if (response.data?.modelLabel) {
                    broadcastModelInfo({
                        id: response.data.modelId || null,
                        label: response.data.modelLabel
                    });
                }
                break;

            case 'error':
                setMessages(prev => {
                    const messagesWithoutLoading = prev.filter(msg => !msg.loading);

                    return [
                        ...messagesWithoutLoading,
                        {
                            sender: 'bot',
                            text: response.error || "An unexpected error occurred.",
                            error: true,
                            timestamp: new Date(),
                            visible: true,
                            messageId: null,
                            localId: generateLocalId(),
                        }
                    ];
                });
                break;
            case 'model_info':
                if (response.modelInfo) {
                    broadcastModelInfo(response.modelInfo);
                }
                break;
            case 'debug':
                if (response.debug) {
                    const { source, status, studentInfo, curriculumData, scheduleData, timestamp, error } = response.debug;
                    const groupLabel = `[MCP Debug] ${source || 'unknown'}${timestamp ? ` @ ${timestamp}` : ''}`;
                    console.groupCollapsed(groupLabel);
                    console.log('Status:', status);
                    if (error) {
                        console.error('Error:', error);
                    }
                    console.log('Student Info:', studentInfo);
                    console.log('Curriculum Data:', curriculumData);
                    console.log('Schedule Data:', scheduleData);
                    console.groupEnd();
                }
                break;
        }
    };

    // Load chat history function
    const loadChatHistory = async (convoId) => {
        if (!convoId || convoId === "undefined") {
            console.warn("⚠️ loadChatHistory called with invalid convoId:", convoId);
            return;
        }

        try {
            // console.log(`📥 Loading chat history for convoId: ${convoId}`);
            const data = await getChatHistory(convoId);
            // Note: Removed debug logging as requested - userTokenUsage is loaded silently
            
            // Set user token usage if available
            if (data.userTokenUsage) {
                setUserTokenUsage(data.userTokenUsage);
            }
            
            if (!data.messages || !Array.isArray(data.messages)) {
                console.error("❌ Invalid chat history format:", data);
                // Fetch personalized greeting as fallback
                getPersonalizedGreeting().then(greetingData => {
                    setMessages([{ text: greetingData.greeting, sender: "bot", timestamp: new Date() }]);
                    if (greetingData.userTokenUsage) {
                        setUserTokenUsage(greetingData.userTokenUsage);
                    }
                }).catch(() => {
                    setMessages([{ text: DEFAULT_GREETING, sender: "bot", timestamp: new Date() }]);
                });
                broadcastModelInfo({ id: null, label: null });
                return;
            }
            
            if (data.messages.length === 0) {
                console.warn("⚠️ Chat history has 0 messages, loading greeting");
                getPersonalizedGreeting().then(greetingData => {
                    setMessages([{ text: greetingData.greeting, sender: "bot", timestamp: new Date() }]);
                    if (greetingData.userTokenUsage) {
                        setUserTokenUsage(greetingData.userTokenUsage);
                    }
                }).catch(() => {
                    setMessages([{ text: DEFAULT_GREETING, sender: "bot", timestamp: new Date() }]);
                });
                setCurrentConvoId(convoId);
                broadcastModelInfo({ id: null, label: null });
                return;
            }

            // console.log(`📋 Processing ${data.messages.length} messages from history`);
            
            // Deduplicate messages by checking for true duplicates (same sender, same text, within 2 seconds)
            // This is less aggressive - only removes actual duplicate messages sent within a very short time window
            const seenMessages = new Map();
            const deduplicatedMessages = data.messages.filter((msg, index) => {
                if (!msg || !msg.text || !msg.sender) {
                    console.warn("⚠️ Skipping invalid message:", msg);
                    return false;
                }
                
                // Normalize text for comparison
                const normalizedText = msg.text.replace(/\s+/g, ' ').trim();
                if (!normalizedText || normalizedText.length === 0) {
                    console.warn("⚠️ Skipping message with empty text:", msg);
                    return false;
                }
                
                // Create a key based on sender, text, and timestamp (rounded to nearest 2 seconds)
                // This allows the same message to appear if sent more than 2 seconds apart
                const timestamp = msg.timestamp ? new Date(msg.timestamp).getTime() : Date.now();
                const timeKey = Math.floor(timestamp / 2000); // 2 second window instead of 1
                const messageKey = `${msg.sender}-${timeKey}-${normalizedText.substring(0, 100)}`;

                // Only remove if we've seen this exact message (sender + text + time window) before
                if (seenMessages.has(messageKey)) {
                    console.warn(`⚠️ True duplicate message detected (within 2s window), removing:`, messageKey);
                    return false;
                }
                
                seenMessages.set(messageKey, true);
                return true;
            });
            
            // console.log(`📋 After deduplication: ${deduplicatedMessages.length} messages (removed ${data.messages.length - deduplicatedMessages.length} duplicates)`);
            
            const formattedMessages = deduplicatedMessages
                .map((msg, index) => {
                    // console.log(`📝 Processing message ${index + 1}/${deduplicatedMessages.length}: sender=${msg.sender}, text=${msg.text?.substring(0, 30)}...`);
                    let text = msg.text;
                    
                    // Check if text itself is duplicated (same text repeated twice)
                    if (text && text.length > 0) {
                        const halfLength = Math.floor(text.length / 2);
                        const firstHalf = text.substring(0, halfLength);
                        const secondHalf = text.substring(halfLength);
                        // If first half equals second half, it's duplicated
                        if (firstHalf === secondHalf && text.length > 20) {
                            console.warn(`⚠️ Message text appears duplicated, using first half only`);
                            text = firstHalf;
                        }
                    }

                    if (msg.sender === 'assistant' || msg.format === 'markdown') {
                        if (typeof text === 'string') {
                            // Replace escaped characters
                            text = text
                                .replace(/\\n/g, '\n')
                                .replace(/\\\|/g, '|')
                                .replace(/\\`/g, '`')
                                .replace(/\\\[/g, '[')
                                .replace(/\\\]/g, ']')
                                .replace(/\\\{/g, '{')
                                .replace(/\\\}/g, '}');

                            // Check for table generation command
                            if (text.includes('generate_table')) {
                                try {
                                    const configMatch = text.match(/generate_table\((.*?)\)/);
                                    if (configMatch && configMatch[1]) {
                                        const tableConfig = JSON.parse(configMatch[1]);
                                        const formattedTable = generateFormattedTable(tableConfig);
                                        if (formattedTable) {
                                            text = formattedTable;
                                        }
                                    }
                                } catch (error) {
                                    console.error("Error reconstructing table:", error);
                                }
                            }
                        }
                    }

                    // Preserve tokenUsage and cost from history
                    // Check if tokenUsage exists and is an object
                    let preservedTokenUsage = null;
                    if (msg.tokenUsage !== undefined && msg.tokenUsage !== null) {
                        if (typeof msg.tokenUsage === 'object') {
                            preservedTokenUsage = msg.tokenUsage;
                        } else {
                            console.warn('⚠️ tokenUsage is not an object:', msg.tokenUsage);
                        }
                    }
                    
                    // Preserve cost - allow 0 as valid value
                    // Check if cost exists (including 0)
                    let preservedCost = null;
                    if (msg.cost !== undefined && msg.cost !== null) {
                        // Cost exists, convert to number if needed
                        preservedCost = typeof msg.cost === 'number' ? msg.cost : parseFloat(msg.cost);
                        // If parseFloat returns NaN, set to null
                        if (isNaN(preservedCost)) {
                            preservedCost = null;
                        }
                    }
                    // Note: if msg.cost is 0, the above condition will catch it (0 !== undefined && 0 !== null)
                    
                    // Debug logging for ALL assistant messages to see what data we have
                    if (msg.sender === 'assistant' || msg.sender === 'bot') {
                        console.log(`📊 Processing assistant message from history:`, {
                            sender: msg.sender,
                            hasTokenUsage: !!msg.tokenUsage,
                            rawTokenUsage: msg.tokenUsage,
                            preservedTokenUsage: preservedTokenUsage,
                            hasCost: msg.cost !== undefined,
                            rawCost: msg.cost,
                            preservedCost: preservedCost,
                            textPreview: text?.substring(0, 50)
                        });
                    }
                    
                    return {
                        text,
                        sender: msg.sender === 'assistant' ? 'bot' : msg.sender,
                        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
                        format: msg.format || (msg.sender === 'assistant' ? 'markdown' : 'plain'),
                        visible: true,
                        model: msg.model || null,
                        modelId: msg.modelId || null,
                        tokenUsage: preservedTokenUsage,
                        cost: preservedCost,
                        messageId: msg._id || null,
                    };
                });

            // console.log(`✅ Formatted ${formattedMessages.length} messages successfully`);
            
            if (formattedMessages.length > 0) {
                setMessages(formattedMessages);
                setCurrentConvoId(convoId);
                setConversationStartTime(data.start_time || data.createdAt || formattedMessages[0].timestamp);
                const lastAssistant = [...formattedMessages].reverse().find(msg => msg.sender === 'bot' && msg.model);
                if (lastAssistant?.model) {
                    broadcastModelInfo({
                        id: lastAssistant.modelId || null,
                        label: lastAssistant.model
                    });
                } else {
                    broadcastModelInfo({ id: null, label: null });
                }
                // console.log(`✅ Chat history loaded and displayed: ${formattedMessages.length} messages for conversation ${convoId}`);
                // console.log(`📋 First message:`, formattedMessages[0]);
                // console.log(`📋 Last message:`, formattedMessages[formattedMessages.length - 1]);
            } else {
                console.warn("⚠️ No formatted messages found, loading greeting");
                // Fetch personalized greeting as fallback
                getPersonalizedGreeting().then(greetingData => {
                    setMessages([{ text: greetingData.greeting, sender: "bot", timestamp: new Date() }]);
                    if (greetingData.userTokenUsage) {
                        setUserTokenUsage(greetingData.userTokenUsage);
                    }
                }).catch(() => {
                    setMessages([{ text: DEFAULT_GREETING, sender: "bot", timestamp: new Date() }]);
                });
                setCurrentConvoId(convoId);
                broadcastModelInfo({ id: null, label: null });
            }
        } catch (error) {
            console.error("Error loading chat history:", error);
            // If there's an error loading chat history, fetch personalized greeting
            getPersonalizedGreeting().then(greeting => {
                setMessages([{ text: greeting, sender: "bot", timestamp: new Date() }]);
            }).catch(() => {
                setMessages([{ text: DEFAULT_GREETING, sender: "bot", timestamp: new Date() }]);
            });
            broadcastModelInfo({ id: null, label: null });
        }
    };

    const loadInitialMessage = useCallback(async () => {
        try {
            if (initialTopic === 'academic-calendar') {
                const intro = await getAcademicCalendarIntro();
                if (intro) {
                    setMessages([{
                        text: intro,
                        sender: "bot",
                        timestamp: new Date(),
                        format: 'markdown',
                        quickPrompts: [
                            { label: "Exam schedules", value: "Can you show me the exam schedules for this term?" },
                            { label: "Term start & end dates", value: "What are the start and end dates for this term?" },
                            { label: "Holiday breaks", value: "Which holiday breaks are coming up this term?" }
                        ]
                    }]);
                    return;
                }
            }

            const greetingData = await getPersonalizedGreeting();
            setMessages([{
                text: greetingData.greeting,
                sender: "bot",
                timestamp: new Date(),
                format: 'markdown'
            }]);
            // Set user token usage if available
            if (greetingData.userTokenUsage) {
                setUserTokenUsage(greetingData.userTokenUsage);
            }
        } catch (error) {
            console.error("Error loading initial message:", error);
            setMessages([{
                text: DEFAULT_GREETING,
                sender: "bot",
                timestamp: new Date()
            }]);
        }
    }, [initialTopic]);

    // Effect for loading chat history when convoId is present
    useEffect(() => {
        if (convoIdFromUrl && convoIdFromUrl !== "undefined") {
            loadChatHistory(convoIdFromUrl);
        } else if (!convoIdFromUrl) {
            // Clear all state for new chat
            setCurrentConvoId(null);
            setConversationStartTime(null);
            broadcastModelInfo({ id: null, label: null });
            // Clear messages and load greeting for new chat
            setMessages([]);
            loadInitialMessage();
            // Remove query params once we've handled initial topic/greeting
            if (typeof window !== 'undefined') {
                window.history.replaceState({}, '', window.location.pathname);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [convoIdFromUrl, loadInitialMessage]);

    const submitInput = async (message) => {
        let timeoutId;
        try {
            requestInProgress.current = true;
            setIsLoading(true);

            // First, immediately show the user's message
            handleStreamingResponse?.({
                type: 'message',
                message: {
                    text: message,
                    sender: 'user',
                    timestamp: new Date(),
                    visible: true,
                    messageId: null,
                    localId: generateLocalId(),
                }
            });

            // Then show loading indicator
            handleStreamingResponse?.({
                type: 'loading',
                loading: true
            });

            // Set a timeout to prevent hanging UI (2 minutes for long responses)
            timeoutId = setTimeout(() => {
                if (requestInProgress.current) {
                    console.warn("Request timeout reached, resetting state");
                    requestInProgress.current = false;

                    handleStreamingResponse?.({
                        type: 'loading',
                        loading: false
                    });

                    handleStreamingResponse?.({
                        type: 'error',
                        error: "Request timed out. Please try again."
                    });
                }
            }, 120000); // 2 minute timeout (120000ms)

            //Handling Reponse
            try {
                // Handle regular text message with streaming
                const response = await sendMessage({ message, conversationID: currentConvoId });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    console.error('Server error details:', errorData);
                    throw new Error(errorData.message || `Server error: ${response.status}`);
                }

                if (!response.body) {
                    throw new Error('Response body is null');
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let fullResponse = '';
                let buffer = ''; // Add buffer for incomplete chunks

                // Remove loading message before starting stream
                handleStreamingResponse?.({
                    type: 'token',
                    token: '',
                    fullResponse: '',
                    removeLoading: true
                });

                try {
                    while (true) {
                        const { value, done } = await reader.read();
                        if (done) break;

                        const chunk = decoder.decode(value);
                        buffer += chunk;

                        // Split on newlines, keeping any remainder in the buffer
                        const lines = buffer.split('\n');
                        buffer = lines.pop() || ''; // Keep the last incomplete line in buffer

                        for (const line of lines) {
                            if (!line.trim() || !line.startsWith('data: ')) continue;

                            let data;
                            try {
                                data = JSON.parse(line.slice(6));
                                
                                // Handle heartbeat messages - reset timeout and keep connection alive
                                if (data.type === 'heartbeat' || data.type === 'processing_complete') {
                                    // Reset timeout when we receive heartbeat or processing complete
                                    if (timeoutId) {
                                        clearTimeout(timeoutId);
                                        // Restart timeout counter
                                        timeoutId = setTimeout(() => {
                                            if (requestInProgress.current) {
                                                console.warn("Request timeout reached, resetting state");
                                                requestInProgress.current = false;
                                                handleStreamingResponse?.({
                                                    type: 'loading',
                                                    loading: false
                                                });
                                                handleStreamingResponse?.({
                                                    type: 'error',
                                                    error: "Request timed out. Please try again."
                                                });
                                            }
                                        }, 120000); // Reset to 2 minutes
                                    }
                                    continue; // Don't process heartbeat as regular data
                                }
                                if (data.type === 'model_info') {
                                    handleStreamingResponse?.({
                                        type: 'model_info',
                                        modelInfo: {
                                            id: data.id || data.modelId || null,
                                            label: data.label || data.modelLabel || null,
                                        }
                                    });
                                    continue;
                                }
                                if (data.type === 'debug') {
                                    handleStreamingResponse?.({
                                        type: 'debug',
                                        debug: data.debug || data.payload || data
                                    });
                                    continue;
                                }
                                
                                // Add detailed error logging
                                if (data.error) {
                                    console.error("Detailed error information:", {
                                        error: data.error,
                                        input: message,
                                        conversationId: currentConvoId,
                                        timestamp: new Date().toISOString()
                                    });
                                }
                            } catch (parseError) {
                                console.error("Error parsing response line:", parseError);
                                continue;
                            }
                            
                            // Reset timeout when we receive actual data (token)
                            if (data.token && timeoutId) {
                                clearTimeout(timeoutId);
                                // Restart timeout counter
                                timeoutId = setTimeout(() => {
                                    if (requestInProgress.current) {
                                        console.warn("Request timeout reached, resetting state");
                                        requestInProgress.current = false;
                                        handleStreamingResponse?.({
                                            type: 'loading',
                                            loading: false
                                        });
                                        handleStreamingResponse?.({
                                            type: 'error',
                                            error: "Request timed out. Please try again."
                                        });
                                    }
                                }, 120000); // Reset to 2 minutes
                            }

                            if (data.error) {
                                console.error("Server returned error:", data.error, data.message);
                                // Clear any existing response
                                handleStreamingResponse?.({
                                    type: 'loading',
                                    loading: false
                                });

                                // Show error message - use message field if available, otherwise use error field
                                const errorMessage = data.message || data.error;
                                handleStreamingResponse?.({
                                    type: 'error',
                                    error: errorMessage === "AI processing error"
                                        ? "I apologize, but I'm having trouble processing your request right now. Please try rephrasing your message or try again later."
                                        : errorMessage
                                });

                                // Release reader lock and return early
                                await reader.cancel();
                                return;
                            }

                            if (data.done) {
                                // console.log(fullResponse);

                                handleStreamingResponse?.({
                                    type: 'complete',
                                    data: {
                                        fullResponse,
                                        ...data
                                    }
                                });
                                break;
                            }

                            if (data.token) {
                                fullResponse += data.token;
                                handleStreamingResponse?.({
                                    type: 'token',
                                    token: data.token,
                                    fullResponse,
                                    sender: 'bot'
                                });
                            }
                        }
                    }
                } catch (streamError) {
                    console.error("Stream processing error:", streamError);
                    // Clear any existing response
                    handleStreamingResponse?.({
                        type: 'loading',
                        loading: false
                    });

                    handleStreamingResponse?.({
                        type: 'error',
                        error: "There was an error processing your request. Please try again."
                    });
                } finally {
                    try {
                        await reader.cancel();
                    } catch (cancelError) {
                        console.error("Error canceling reader:", cancelError);
                    }
                }
            } finally {
                if (timeoutId) clearTimeout(timeoutId);
            }

        } catch (error) {
            console.error("Error in handleSubmit:", error);

            // Clear any loading indicators
            handleStreamingResponse?.({
                type: 'loading',
                loading: false
            });

            // Provide a more user-friendly error message
            const errorMessage = error.message || "An unknown error occurred";
            let userMessage = errorMessage;

            if (errorMessage.includes("AI processing error")) {
                userMessage = "Sorry, there was an error processing your request. Please try again.";
            } else if (errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError")) {
                userMessage = "Network error. Please check your connection and try again.";
            }

            handleStreamingResponse?.({
                type: 'error',
                error: userMessage
            });
        } finally {
            //release lock
            requestInProgress.current = false;
            setIsLoading(false);
        }
    };

    return {
        messages,
        currentConvoId,
        conversationStartTime,
        submitInput,
        isLoading,
        modelInfo,
        userTokenUsage,
    };
};

export default useChat;
