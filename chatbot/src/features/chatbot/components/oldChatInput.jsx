import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, X, File } from "lucide-react";
import { uploadFile } from "../services/chatService";

const InputChatBox = ({ input, setInput, handleSendMessage, onStreamingResponse, currentConvoId }) => {
    const [files, setFiles] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const submitLock = useRef(false);
    const requestInProgress = useRef(false);
    const textareaRef = useRef(null);

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        if (((!input || typeof input !== 'string' || !input.trim()) && files.length === 0) ||
            isUploading ||
            submitLock.current ||
            isSubmitting ||
            requestInProgress.current) {
            return;
        }

        let timeoutId;

        try {
            submitLock.current = true;
            requestInProgress.current = true;
            setIsSubmitting(true);

            const currentInput = input;
            setInput(''); // Clear input immediately

            // First, immediately show the user's message
            onStreamingResponse?.({
                type: 'message',
                message: {
                    text: currentInput,
                    sender: 'user',
                    timestamp: new Date()
                }
            });

            // Then show loading indicator
            onStreamingResponse?.({
                type: 'loading',
                loading: true
            });

            // Get userId from sessionStorage
            const userId = localStorage.getItem('userId');
            if (!userId) {
                throw new Error('User session not found. Please log in again.');
            }

            // Set a timeout to prevent hanging UI
            timeoutId = setTimeout(() => {
                if (requestInProgress.current) {
                    console.warn("Request timeout reached, resetting state");
                    requestInProgress.current = false;
                    submitLock.current = false;
                    setIsSubmitting(false);

                    onStreamingResponse?.({
                        type: 'loading',
                        loading: false
                    });

                    onStreamingResponse?.({
                        type: 'error',
                        error: "Request timed out. Please try again."
                    });
                }
            }, 30000); // 30 second timeout

            try {
                if (files.length > 0) {
                    for (const file of files) {
                        if (file.size > 10 * 1024 * 1024) {
                            throw new Error(`File ${file.name} exceeds 10MB limit`);
                        }

                        const formData = new FormData();
                        formData.append('file', file);

                        const result = await uploadFile(formData, (progress) => {
                            setUploadProgress(progress);
                        });

                        if (result && result.success) {
                            const message = input.trim() || "Please analyze this file";
                            // Add conversationId and userId to file analysis request
                            const response = await fetch('/api/chat-stream', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    message,
                                    fileContent: result.text,
                                    conversationId: currentConvoId,
                                    isNewChat: false, // Never create new chat for file uploads
                                    userId // <-- add userId
                                })
                            });

                            const reader = response.body.getReader();
                            const decoder = new TextDecoder();
                            let fullResponse = '';

                            while (true) {
                                let value, done;
                                try {
                                    const readResult = await reader.read();
                                    value = readResult.value;
                                    done = readResult.done;
                                } catch (err) {
                                    console.error("Error reading file response stream:", err);
                                    throw new Error("Connection interrupted during file processing. Please try again.");
                                }

                                if (done) break;

                                try {
                                    const chunk = decoder.decode(value);
                                    const lines = chunk.split('\n');

                                    for (const line of lines) {
                                        if (!line || !line.startsWith('data: ')) continue;

                                        try {
                                            const data = JSON.parse(line.slice(6));

                                            if (data.error) {
                                                console.error("Server returned error during file processing:", data);
                                                throw new Error(data.message || data.error);
                                            }

                                            if (data.done) {
                                                onStreamingResponse?.({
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
                                                onStreamingResponse?.({
                                                    type: 'token',
                                                    token: data.token,
                                                    fullResponse
                                                });
                                            }
                                        } catch (parseError) {
                                            console.error("Error parsing file response:", parseError, "Line:", line);
                                            // Continue processing other lines even if one fails
                                        }
                                    }
                                } catch (chunkError) {
                                    console.error("Error processing file response chunk:", chunkError);
                                    throw new Error("Failed to process server response for file. Please try again.");
                                }
                            }

                            setInput("");
                            setFiles([]);
                        }
                    }
                } else {
                    // Handle regular text message with streaming
                    const payload = {
                        message: currentInput,
                        conversationId: currentConvoId || undefined, // Convert null to undefined
                        isNewChat: !currentConvoId,
                        userId
                    };

                    // Validate payload before sending
                    // console.log('Sending payload:', payload);

                    const response = await fetch('/api/chat-stream', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                            // 'Authorization': `Bearer ${localStorage.getItem('token')}`
                        },
                        body: JSON.stringify(payload)
                    });

                    // // Add detailed response logging
                    // console.log('Response status:', response.status);
                    // console.log('Response headers:', Object.fromEntries(response.headers.entries()));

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
                    onStreamingResponse?.({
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
                                            input: currentInput,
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
                                    onStreamingResponse?.({
                                        type: 'loading',
                                        loading: false
                                    });

                                    // Show error message
                                    onStreamingResponse?.({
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
                                    onStreamingResponse?.({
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
                                    onStreamingResponse?.({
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
                        onStreamingResponse?.({
                            type: 'loading',
                            loading: false
                        });

                        onStreamingResponse?.({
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

                    setInput("");
                }
            } finally {
                // Clear the timeout if it exists
                if (timeoutId) clearTimeout(timeoutId);
            }
        } catch (error) {
            console.error("Error in handleSubmit:", error);

            // Clear any loading indicators
            onStreamingResponse?.({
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

            onStreamingResponse?.({
                type: 'error',
                error: userMessage
            });

            // If the error happened during file processing, clear the files
            if (isUploading) {
                setFiles([]);
            }
        } finally {
            // Immediately release locks to allow retry
            submitLock.current = false;
            requestInProgress.current = false;
            setIsSubmitting(false);
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    // set input and changes teh height of textbox depending on chat
    const handleInputChange = (e) => {
        setInput(e.target.value);

        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto'; // Reset height
            const newHeight = Math.min(textarea.scrollHeight, 120);
            textarea.style.height = newHeight + 'px';

            // Only show scroll when at max height
            if (textarea.scrollHeight > 120) {
                textarea.style.overflowY = 'auto';
            } else {
                textarea.style.overflowY = 'hidden';
            }
        }
    };

    // Clean up function to reset locks on unmount
    useEffect(() => {
        return () => {
            submitLock.current = false;
            requestInProgress.current = false;
        };
    }, []);

    const handleKeyDown = async (e) => {
        // Check for submission conditions
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();

            // Prevent submission if already in progress or input is empty
            if (isSubmitting || submitLock.current || requestInProgress.current) {
                // console.log("Submission in progress, ignoring Enter key");
                return;
            }

            if (!input.trim() && files.length === 0) {
                // console.log("No input or files to submit");
                return;
            }

            try {
                await handleSubmit(e);
            } catch (err) {
                console.error("Error in handleKeyDown:", err);
                // Ensure locks are released if handleSubmit throws an error
                submitLock.current = false;
                requestInProgress.current = false;
                setIsSubmitting(false);
            }
        } else if (e.key === 'Enter' && e.shiftKey) {
            e.preventDefault();
            const cursorPosition = e.target.selectionStart;
            const textBeforeCursor = input.substring(0, cursorPosition);
            const textAfterCursor = input.substring(cursorPosition);
            setInput(textBeforeCursor + '\n' + textAfterCursor);

            // Use requestAnimationFrame for better performance
            requestAnimationFrame(() => {
                const textarea = e.target;
                if (textarea) {
                    textarea.selectionStart = cursorPosition + 1;
                    textarea.selectionEnd = cursorPosition + 1;
                    textarea.focus();
                }
            });
        }
    };

    const handleFileChange = (event) => {
        const selectedFiles = Array.from(event.target.files);
        if (selectedFiles.length > 0) {
            setFiles(prevFiles => [...prevFiles, ...selectedFiles]);
            event.target.value = '';
        }
    };

    return (
        <div className="flex w-full max-w-6xl mx-auto">
            <div className="flex flex-col bg-white border border-gray-200 rounded-lg shadow-lg px-40 py-2">

                {/* Progress Bar */}
                {/* {isUploading && (
          <div className="w-full h-2 bg-gray-200 rounded-full mb-2">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )} */}

                {/*Pop up contianer for the files*/}
                {files.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2 p-2 bg-gray-50 rounded-md">
                        {files.map((file, index) => (
                            <div key={index} className="flex items-center bg-white border rounded px-2 py-1">
                                <File className="w-4 h-4 mr-2 text-gray-500" />
                                <span className="text-sm">{file.name}</span>
                                <button
                                    onClick={() => {
                                        setFiles(files.filter((_, i) => i !== index));
                                        if (files.length === 1) setInput("");
                                    }}
                                    className="ml-2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/*The main input box */}
                <div className="flex items-end space-x-2">
                    {/* File Upload Button */}
                    <input
                        type="file"
                        id="file-upload"
                        onChange={handleFileChange}
                        className="hidden"
                        multiple
                    />
                    <label
                        htmlFor="file-upload"
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full cursor-pointer"
                    >
                        <Paperclip className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    </label>

                    {/* Text area */}
                    <textarea
                        ref={textareaRef} // Add this ref
                        value={input}
                        onChange={handleInputChange} // Change this function
                        onKeyDown={handleKeyDown}
                        placeholder="Type your message..."
                        // className="flex-1 outline-none resize-none min-h-[40px] max-h-[120px] overflow-y-auto"
                        className="flex-1 outline-none resize-none min-h-[40px] max-h-[120px] overflow-y-auto p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent"
                        disabled={isUploading || isSubmitting}
                        rows={1} // Start with 1 row
                    />

                    {/* Submit button */}
                    <div>
                        <button
                            onClick={handleSubmit}
                            disabled={isUploading || isSubmitting || (!input.trim() && files.length === 0)}
                            // className="bg-green-900 p-2 rounded-full disabled:opacity-50"
                            // className="rounded-full text-gray-500 hover:text-green-500 hover:bg-green-50 transition-colors duration-200 disabled:opacity-50"
                            className={`rounded-full ${!(isUploading || isSubmitting || (!input.trim() && files.length === 0))
                                ? 'text-green-500 transition-colors duration-200 hover:text-green-700'
                                : 'opacity-50'
                                }`}
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </div>

                </div>

            </div>
        </div>
    );
};

export default InputChatBox;
