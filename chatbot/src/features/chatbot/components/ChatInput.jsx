import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, X, File } from "lucide-react";

// const InputChatBox = ({ input, setInput, onStreamingResponse, currentConvoId }) => {
const InputChatBox = ({ isLoading, submitInput }) => {

    const [input, setInput] = useState('');

    const textareaRef = useRef(null);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            const newHeight = Math.min(textarea.scrollHeight, 120);
            textarea.style.height = newHeight + 'px';
            textarea.style.overflowY = textarea.scrollHeight > 120 ? 'auto' : 'hidden';
        }
    }, [input]);

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        const currentInput = input;
        setInput(''); // Clear input immediately

        if (!currentInput.trim()) return;
        submitInput(currentInput.trim());

    };

    //HandleText Area when Input Change
    const handleInputChange = (e) => {
        // setInput(e.target.value);
        setInput(e.target.value);

        // const textarea = textareaRef.current;
        // if (textarea) {
        //     textarea.style.height = 'auto'; // Reset height
        //     const newHeight = Math.min(textarea.scrollHeight, 120);
        //     textarea.style.height = newHeight + 'px';

        //     // Only show scroll when at max height
        //     if (textarea.scrollHeight > 120) {
        //         textarea.style.overflowY = 'auto';
        //     } else {
        //         textarea.style.overflowY = 'hidden';
        //     }
        // }
    };

    // Clean up function to reset locks on unmount
    // useEffect(() => {
    //     return () => {
    //         submitLock.current = false;
    //         requestInProgress.current = false;
    //     };
    // }, []);

    const handleKeyDown = async (e) => {
        // Check for submission conditions
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();

            // Prevent submission if already in progress or input is empty
            // if (isSubmitting || submitLock.current || requestInProgress.current) {
            //     console.log("Submission in progress, ignoring Enter key");
            //     return;
            // }
            // if (isLoading) {
            //     console.log("Submission in progress, ignoring Enter key");
            //     return;
            // }

            // if (!input.trim() && files.length === 0) {
            //     console.log("No input or files to submit");
            //     return;
            // }

            try {
                await handleSubmit(e);
            } catch (err) {
                console.error("Error in handleKeyDown:", err);
                // Ensure locks are released if handleSubmit throws an error
                // submitLock.current = false;
                // requestInProgress.current = false;
                // setIsSubmitting(false);
            }
        } else if (e.key === 'Enter' && e.shiftKey) {
            e.preventDefault();

            // inserting next line 
            const cursorPosition = e.target.selectionStart;
            // const textBeforeCursor = input.substring(0, cursorPosition);
            // const textAfterCursor = input.substring(cursorPosition);
            const textBeforeCursor = input.substring(0, cursorPosition);
            const textAfterCursor = input.substring(cursorPosition);
            setInput(textBeforeCursor + '\n' + textAfterCursor);

            // Use requestAnimationFrame for better performance
            // requestAnimationFrame(() => {
            //     const textarea = textareaRef.current;
            //     if (textarea) {
            //         // Set cursor to new line position
            //         textarea.selectionStart = textarea.selectionEnd = cursorPosition + 1;

            //         // Manually trigger resizing logic
            //         textarea.style.height = 'auto';
            //         const newHeight = Math.min(textarea.scrollHeight, 120);
            //         textarea.style.height = newHeight + 'px';
            //         textarea.style.overflowY = textarea.scrollHeight > 120 ? 'auto' : 'hidden';

            //         textarea.focus();
            //     }
            // });
        }
    };

    // const handleFileChange = (event) => {
    //     const selectedFiles = Array.from(event.target.files);
    //     if (selectedFiles.length > 0) {
    //         setFiles(prevFiles => [...prevFiles, ...selectedFiles]);
    //         event.target.value = '';
    //     }
    // };

    return (
        <div className="flex flex-col w-full max-w-4xl mx-auto px-4">
            <div className="flex flex-col bg-white/90 backdrop-blur-sm border border-gray-200/50 rounded-2xl shadow-2xl px-6 py-4 transition-all duration-300 hover:shadow-xl focus-within:shadow-xl focus-within:border-emerald-300">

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
                {/* {files.length > 0 && (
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
                )} */}

                {/* <div className="flex items-end space-x-2">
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

                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your message..."
                    // className="flex-1 outline-none resize-none min-h-[40px] max-h-[120px] overflow-y-auto text-gray-800 dark:text-gray-200"
                    className="flex-1 outline-none resize-none h-auto min-h-[40px] max-h-[120px] overflow-y-auto"
                    disabled={isUploading || isSubmitting}
                    // rows={input.split('\n').length > 3 ? 3 : input.split('\n').length || 1}
                    rows="1"
                />

                <button
                    onClick={handleSubmit}
                    disabled={isUploading || isSubmitting || (!input.trim() && files.length === 0)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full disabled:opacity-50"
                >
                    <Send className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </button>
                </div> */}

                {/*The main input box */}
                <div className="flex items-end gap-4">
                    {/* Text area container */}
                    <div className="flex-1 relative">
                        <textarea
                            ref={textareaRef}
                            value={input}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder="Type your message to the assistant..."
                            className="w-full outline-none resize-none min-h-[44px] max-h-[120px] overflow-y-auto px-4 py-3 bg-gray-50/50 border border-gray-200/50 rounded-xl transition-all duration-300 focus:bg-white focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100 placeholder-gray-400 text-gray-700 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
                            disabled={isLoading}
                            rows={1}
                        />
                        
                        {/* Character counter or loading indicator */}
                        {input.length > 0 && (
                            <div className="absolute bottom-1 right-3 text-xs text-gray-400">
                                {input.length}
                            </div>
                        )}
                    </div>

                    {/* Submit button */}
                    <div className="pb-1">
                        <button
                            onClick={handleSubmit}
                            disabled={!input.trim() || isLoading}
                            className={`group relative p-3 rounded-xl transition-all duration-300 transform ${
                                !input.trim() || isLoading
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700 hover:scale-105 hover:shadow-lg active:scale-95'
                            }`}
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <Send className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                            )}
                        </button>
                    </div>
                </div>
                
                {/* Typing indicator */}
                <div className="flex items-center justify-between mt-2 px-1 min-h-[20px]">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-xs text-gray-400">
                            <span>Press</span>
                            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500 font-mono">Enter</kbd>
                            <span>to send,</span>
                            <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500 font-mono">Shift+Enter</kbd>
                            <span>for new line</span>
                        </div>
                    </div>
                    
                    {isLoading && (
                        <div className="flex items-center gap-2 text-xs text-emerald-600">
                            <div className="flex gap-1">
                                <div className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-1 h-1 bg-emerald-400 rounded-full animate-bounce"></div>
                            </div>
                            <span>Assistant is thinking...</span>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default InputChatBox;
