// hooks/useChat.js
import { useState, useRef, useEffect } from "react";
import { sendMessage, getChatHistory } from "../services/chatServices.js";

const getInitialGreeting = () => {
    // Can include personalized greeting logic here.
    return "Hello! 👋 I'm FEUbie, your AI assistant. How can I help you today?";
};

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
const useChat = (convoIdFromUrl) => {
    const [messages, setMessages] = useState([]);
    const [currentConvoId, setCurrentConvoId] = useState(convoIdFromUrl || null);
    const [conversationStartTime, setConversationStartTime] = useState(null);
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
                    } else {
                        // Add new bot message
                        messagesWithoutLoading.push({
                            sender: 'bot',
                            text: response.fullResponse,
                            timestamp: new Date()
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
                            timestamp: new Date()
                        }];
                    }
                    return messagesWithoutLoading;
                });
                break;

            case 'complete':
                if (response.data?.conversationId) {
                    setCurrentConvoId?.(response.data.conversationId);
                    // setInput(""); // Clear input after message is complete

                    // Remove loading message when complete
                    setMessages(prev => prev.filter(msg => !msg.loading));
                }
                break;

            case 'error':
                setMessages(prev => {
                    const messagesWithoutLoading = prev.filter(msg => !msg.loading);

                    return [
                        ...messagesWithoutLoading,
                        {
                            sender: 'bot',
                            // text: response.error || "An unexpected error occurred.",
                            text: "An unexpected error occurred.",

                            error: true,
                            timestamp: new Date()
                        }
                    ];
                });
                break;
        }
    };

    // Load chat history function
    const loadChatHistory = async (convoId) => {
        if (!convoId || convoId === "undefined") return;

        try {
            const data = await getChatHistory(convoId);
            if (!data.messages || !Array.isArray(data.messages)) {
                console.error("Invalid chat history format:", data);
                setMessages([{ text: getInitialGreeting(), sender: "bot" }]);
                return;
            }

            const formattedMessages = data.messages
                .filter(msg => msg && msg.text && msg.sender)
                .map(msg => {
                    let text = msg.text;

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

                    return {
                        text,
                        sender: msg.sender === 'assistant' ? 'bot' : msg.sender,
                        timestamp: msg.timestamp || new Date(),
                        format: msg.format || (msg.sender === 'assistant' ? 'markdown' : 'plain'),
                        visible: true
                    };
                });

            if (formattedMessages.length > 0) {
                setMessages(formattedMessages);
                setConversationStartTime(data.createdAt || formattedMessages[0].timestamp);
            } else {
                setMessages([{ text: getInitialGreeting(), sender: "bot" }]);
            }
            setCurrentConvoId(convoId);
        } catch (error) {
            console.error("Error loading chat history:", error);
            setMessages([{ text: "Error: Unable to load chat history.", sender: "bot" }]);
        }
    };

    // Effect for loading chat history
    useEffect(() => {
        if (convoIdFromUrl && convoIdFromUrl !== "undefined") {
            loadChatHistory(convoIdFromUrl);
        }
    }, [convoIdFromUrl]);

    // Effect for resetting chat
    useEffect(() => {
        if (!convoIdFromUrl) {
            setMessages([{ text: getInitialGreeting(), sender: "bot" }]);
            setCurrentConvoId(null);
            setConversationStartTime(null);
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, [convoIdFromUrl]);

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
                    timestamp: new Date()
                }
            });

            // Then show loading indicator
            handleStreamingResponse?.({
                type: 'loading',
                loading: true
            });

            // Set a timeout to prevent hanging UI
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
            }, 30000); // 30 second timeout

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

                            if (data.error) {
                                console.error("Server returned error:", data.error);
                                // Clear any existing response
                                handleStreamingResponse?.({
                                    type: 'loading',
                                    loading: false
                                });

                                // Show error message
                                handleStreamingResponse?.({
                                    type: 'error',
                                    error: data.error === "AI processing error"
                                        ? "I apologize, but I'm having trouble processing your request right now. Please try rephrasing your message or try again later."
                                        : data.error
                                });

                                // Release reader lock and return early
                                await reader.cancel();
                                return;
                            }

                            if (data.done) {
                                //for testing only
                                console.log(fullResponse);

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
    };
};

export default useChat;
