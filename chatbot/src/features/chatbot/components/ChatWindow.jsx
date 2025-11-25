// components/ChatWindow.jsx

import React, { useState, useEffect, forwardRef, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
// import LoadingAnimation from "../../../components/LoadingAnimation";
import { File, ExternalLink, Search, Bookmark, BookmarkCheck, Bot } from "lucide-react";
import { buildBookmarkKeyFromMessage, buildBookmarkKeyFromBookmark } from "../../bookmarks/utils/bookmarkUtils";

// Utility function to generate dynamic tables in markdown format
const generateDynamicTable = (data) => {
    try {
        // Parse the data if it's a string
        const tableData = typeof data === 'string' ? JSON.parse(data) : data;

        if (!tableData || !tableData.type) {
            throw new Error('Invalid table data format');
        }

        switch (tableData.type) {
            case 'multiplication':
                return generateMultiplicationTable(tableData);
            case 'data':
                return generateDataTable(tableData);
            default:
                throw new Error('Unsupported table type');
        }
    } catch (error) {
        console.error('Table generation error:', error);
        return '| Error | \n|---|\n| Failed to generate table |';
    }
};

// Generate multiplication table
const generateMultiplicationTable = (config) => {
    const { size = 5, startNum = 1, endNum = null } = config;
    const actualEndNum = endNum || startNum + size - 1;

    // Validate input
    if (actualEndNum < startNum || size <= 0 || size > 20) {
        throw new Error('Invalid multiplication table parameters');
    }

    // Generate header row
    let table = '| × |' + Array.from(
        { length: actualEndNum - startNum + 1 },
        (_, i) => ` ${startNum + i} |`
    ).join('') + '\n';

    // Generate separator row
    table += '|---|' + Array.from(
        { length: actualEndNum - startNum + 1 },
        () => '---|'
    ).join('') + '\n';

    // Generate multiplication rows
    for (let i = startNum; i <= actualEndNum; i++) {
        table += `| ${i} |` + Array.from(
            { length: actualEndNum - startNum + 1 },
            (_, j) => ` ${i * (startNum + j)} |`
        ).join('') + '\n';
    }

    return table;
};

// Generate data table for any structured data
const generateDataTable = (config) => {
    const { headers, rows } = config;

    if (!headers || !rows || !Array.isArray(headers) || !Array.isArray(rows)) {
        throw new Error('Invalid data table format');
    }

    // Generate header row
    let table = '|' + headers.map(header => ` ${header} |`).join('') + '\n';

    // Generate separator row
    table += '|' + headers.map(() => '---|').join('') + '\n';

    // Generate data rows
    rows.forEach(row => {
        if (Array.isArray(row)) {
            table += '|' + row.map(cell => ` ${cell} |`).join('') + '\n';
        }
    });

    return table;
};

const markdownComponents = {
    code({ node, inline, className, children, ...props }) {
        const match = /language-(\w+)/.exec(className || "");
        const content = String(children).replace(/\n$/, "");

        // Check if content is a table generation request
        if (content.includes('generate_table')) {
            try {
                // Extract the table configuration
                const configMatch = content.match(/generate_table\((.*?)\)/);
                if (configMatch && configMatch[1]) {
                    return (
                        <div className="overflow-x-auto my-4">
                            <ReactMarkdown
                                components={markdownComponents}
                                remarkPlugins={[remarkGfm]}
                            >
                                {generateDynamicTable(configMatch[1])}
                            </ReactMarkdown>
                        </div>
                    );
                }
            } catch (error) {
                console.error('Table generation error:', error);
            }
        }

        return !inline && match ? (
            <SyntaxHighlighter
                style={vscDarkPlus}
                language={match[1]}
                PreTag="div"
                className="rounded-md"
                {...props}
            >
                {content}
            </SyntaxHighlighter>
        ) : (
            <code className={className} {...props}>
                {children}
            </code>
        );
    },
    ul({ node, ...props }) {
        return <ul className="list-disc pl-6 mb-4" {...props} />;
    },
    ol({ node, ...props }) {
        return <ol className="list-decimal pl-6 mb-4" {...props} />;
    },
    h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-4" {...props} />,
    h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-3" {...props} />,
    h3: ({ node, ...props }) => <h3 className="text-md font-bold mb-2" {...props} />,
    p: ({ node, ...props }) => <p className="pt-1 pb-2" {...props} />,
    table: ({ node, ...props }) => (
        <div className="overflow-x-auto my-4">
            <table className="min-w-full border-collapse border-2 border-gray-500 table-auto" {...props} />
        </div>
    ),
    thead: ({ node, ...props }) => (
        <thead className="bg-gray-200" {...props} />
    ),
    tbody: ({ node, ...props }) => (
        <tbody className="bg-white divide-y divide-gray-300" {...props} />
    ),
    tr: ({ node, ...props }) => (
        <tr className="border-b-2 border-gray-300 hover:bg-gray-50" {...props} />
    ),
    th: ({ node, ...props }) => (
        <th className="px-6 py-3 text-center text-sm font-bold text-gray-800 uppercase tracking-wider border-r-2 border-gray-300 last:border-r-0" {...props} />
    ),
    td: ({ node, ...props }) => (
        <td className="px-6 py-3 text-center text-base text-gray-900 border-r-2 border-gray-300 last:border-r-0" {...props} />
    ),
    a: ({ node, ...props }) => {
        const href = props.href || '';
        // Check if it's an Excel export link (handle both /api/export/excel and api/export/excel)
        const isExcelDownload = href.includes('/api/export/excel') || href.includes('api/export/excel');
        
        const handleExcelDownload = async (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            try {
                // Normalize the URL - ensure it starts with / if it's a relative path
                let normalizedHref = href;
                if (!href.startsWith('http') && !href.startsWith('/')) {
                    normalizedHref = '/' + href;
                } else if (href.startsWith('http')) {
                    normalizedHref = href;
                } else {
                    normalizedHref = href;
                }

                // Remove any hash-based routing prefix (/#/) that shouldn't be sent to the server
                if (normalizedHref.startsWith('/#/')) {
                    normalizedHref = normalizedHref.replace('/#/', '/');
                }
                if (normalizedHref.startsWith('#/')) {
                    normalizedHref = normalizedHref.replace('#/', '/');
                }
                
                const url = normalizedHref.startsWith('http') 
                    ? normalizedHref 
                    : `${window.location.origin}${normalizedHref}`;
                
                // console.log('Downloading Excel from:', url);
                
                const response = await fetch(url, {
                    method: 'GET',
                    credentials: 'include',
                    headers: {
                        'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    }
                });
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('Download failed:', response.status, errorText);
                    throw new Error(`Failed to download Excel file: ${response.status} ${response.statusText}`);
                }
                
                const blob = await response.blob();
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;
                
                // Extract filename from Content-Disposition header or use default
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'curriculum.xlsx';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }
                
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);
            } catch (error) {
                console.error('Error downloading Excel file:', error);
                alert(`Failed to download Excel file: ${error.message}. Please check the console for details.`);
            }
        };
        
        if (isExcelDownload) {
            return (
                <button
                    onClick={handleExcelDownload}
                    onMouseDown={(e) => e.preventDefault()} // Prevent any default link behavior
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors duration-200 font-medium text-sm shadow-md hover:shadow-lg my-2"
                    type="button"
                >
                    <File className="w-4 h-4" />
                    {props.children || 'Download Excel File'}
                </button>
            );
        }
        
        return (
            <a
                {...props}
                className="text-emerald-600 hover:text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition-colors duration-200 flex items-center gap-1 break-all"
                target="_blank"
                rel="noopener noreferrer"
            >
                {props.children}
                <ExternalLink className="w-3 h-3 inline opacity-70" />
            </a>
        );
    },
};

const WebSearchResults = ({ results }) => {
    if (!results) return null;

    return (
        <div className="mt-4 p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4 text-blue-700">
                <div className="p-2 bg-blue-100 rounded-lg">
                    <Search className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm">Web Search Results</h3>
            </div>

            {results.abstract && (
                <div className="mb-4 p-3 bg-white/70 rounded-lg border border-blue-100">
                    <p className="text-gray-700 text-sm leading-relaxed">{results.abstract}</p>
                </div>
            )}

            {results.relatedTopics && results.relatedTopics.length > 0 && (
                <div>
                    <h4 className="font-medium text-gray-700 mb-3 text-sm">Related Topics:</h4>
                    <div className="space-y-2">
                        {results.relatedTopics.slice(0, 3).map((topic, index) => (
                            <div key={index} className="flex items-start gap-2 p-2 bg-white/50 rounded-lg">
                                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
                                <span className="text-gray-600 text-sm">{topic.Text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const Message = forwardRef(({ message, index, onQuickPrompt, userTokenUsage, onBookmarkToggle, isBookmarked, bookmarkBusy }, ref) => {
    const [usedPrompts, setUsedPrompts] = useState([]);

    const handleQuickPromptClick = (prompt) => {
        if (!prompt || usedPrompts.includes(prompt.label || prompt.value)) {
            return;
        }
        const valueToSend = prompt.value || prompt.label;
        if (valueToSend && typeof onQuickPrompt === 'function') {
            onQuickPrompt(valueToSend);
        }
        setUsedPrompts((prev) => [...prev, prompt.label || prompt.value]);
    };

    // Ensure text is properly formatted
    let text = message.text;
    if (message.format === 'markdown' || message.sender === 'bot') {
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
        }
    }

    const isUser = message.sender === "user";
    const isBot = message.sender === "bot";
    const animationDelayMs = Math.min(index, 6) * 80;
    const animationStyle = {
        animationDelay: `${animationDelayMs}ms`,
        animationFillMode: 'forwards'
    };

    return (
        <div 
            ref={ref}
            className={`flex items-start gap-3 group transition-all duration-300 ease-out opacity-0 transform translate-y-4 animate-message-in ${
                isUser ? "justify-end" : "justify-start"
            }`}
            style={animationStyle}
        >
            {/* Bot Avatar */}
            {isBot && (
                <div className="relative">
                    <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg ring-2 ring-emerald-100 transition-all duration-300 group-hover:ring-4 group-hover:ring-emerald-200">
                        <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse"></div>
                </div>
            )}

            {/* Message Content */}
            <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[75%] md:max-w-[65%]`}>
                {/* Message Bubble */}
                {message.loading ? (
                    <div className="bg-white/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-xl border border-gray-100 animate-pulse">
                        <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce"></div>
                            </div>
                            <span className="text-sm text-gray-500 ml-2">Assistant is typing...</span>
                        </div>
                    </div>
                ) : (
                    <div
                        className={`relative px-6 py-4 rounded-2xl shadow-lg transition-all duration-300 hover:shadow-xl ${
                            isUser 
                                ? "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-br-md" 
                                : "bg-white/90 backdrop-blur-sm text-gray-800 border border-gray-100 rounded-bl-md"
                        } ${message.isUploading ? "opacity-50" : ""}`}
                    >
                        {onBookmarkToggle && !message.loading && isBot && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onBookmarkToggle(message, index);
                                }}
                                disabled={bookmarkBusy}
                                className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white "
                                title={isBookmarked ? "Remove bookmark" : "Save bookmark"}
                            >
                                {bookmarkBusy ? (
                                    <svg className="animate-spin w-4 h-4 text-emerald-500" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                                    </svg>
                                ) : isBookmarked ? (
                                    <BookmarkCheck className="w-5 h-5 text-gray-900 drop-shadow-sm" strokeWidth={2.6} fill="currentColor" />
                                ) : (
                                    <Bookmark className="w-5 h-5 text-gray-900 drop-shadow-sm" strokeWidth={2.6} fill="currentColor" />
                                )}
                            </button>
                        )}

                        {/* Message Content */}
                        <div className={isUser ? "text-white" : "text-gray-800"}>
                            {(message.format === 'markdown' || isBot) ? (
                                <div className="prose prose-sm max-w-none overflow-x-auto prose-headings:text-gray-800 prose-p:text-gray-700 prose-strong:text-gray-800 prose-code:text-emerald-600 prose-code:bg-emerald-50 prose-code:px-1 prose-code:rounded">
                                    <ReactMarkdown
                                        components={markdownComponents}
                                        remarkPlugins={[remarkGfm]}
                                    >
                                        {text}
                                    </ReactMarkdown>
                                    {message.webResults && <WebSearchResults results={message.webResults} />}
                                </div>
                            ) : (
                                <p className="break-words whitespace-pre-wrap leading-relaxed">{message.text}</p>
                            )}
                        </div>

                        {/* Message tail */}
                        <div className={`absolute top-4 w-0 h-0 ${
                            isUser 
                                ? "right-0 border-l-8 border-l-emerald-500 border-t-8 border-t-transparent border-b-8 border-b-transparent transform translate-x-2"
                                : "left-0 border-r-8 border-r-white border-t-8 border-t-transparent border-b-8 border-b-transparent transform -translate-x-2"
                        }`}></div>
                    </div>
                )}

                {/* Timestamp, Token Usage, and Cost */}
                <div className={`text-xs text-gray-400 mt-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
                    isUser ? "text-right" : "text-left"
                }`}>
                    <div className={`flex items-center gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
                        {message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        {!isUser && message.tokenUsage && message.tokenUsage.total_tokens > 0 && (
                            <>
                                <span className="text-gray-500">
                                    • {message.tokenUsage.total_tokens.toLocaleString()} tokens
                                </span>
{userTokenUsage && userTokenUsage.tokenLimit && userTokenUsage.tokenLimit > 0 ? (
                                    <span className="text-emerald-600 font-medium">
                                        • {userTokenUsage.totalTokensUsed?.toLocaleString() || 0} / {userTokenUsage.tokenLimit.toLocaleString()} total
                                    </span>
                                ) : null}
                            </>
                        )}
                    </div>
                </div>

                {/* Quick action prompts */}
                {message.quickPrompts && message.quickPrompts.length > 0 && !isUser && (
                    <div className="flex flex-wrap gap-2 mt-3">
                        {message.quickPrompts.map((prompt, promptIndex) => {
                            const label = prompt?.label || prompt?.value;
                            if (!label) return null;
                            const promptKey = `${label}-${promptIndex}`;
                            const isUsed = usedPrompts.includes(prompt.label || prompt.value);
                            return (
                                <button
                                    key={promptKey}
                                    type="button"
                                    className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors duration-200 ${
                                        isUsed
                                            ? "bg-gray-200 text-gray-500 border-gray-200 cursor-not-allowed"
                                            : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                    }`}
                                    onClick={() => handleQuickPromptClick(prompt)}
                                    disabled={isUsed}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* User Avatar */}
            {isUser && (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-600 to-gray-800 flex items-center justify-center text-white font-semibold text-sm shadow-lg ring-2 ring-gray-200 transition-all duration-300 group-hover:ring-4 group-hover:ring-gray-300">
                    U
                </div>
            )}
        </div>
    );
});
Message.displayName = "Message";

const ChatWindow = ({ messages, messagesEndRef, onQuickPrompt, userTokenUsage, conversationId, bookmarkLookup = new Map(), onToggleBookmark, bookmarkBusyKeys = new Set(), activeBookmark }) => {
    // Debug: Log userTokenUsage to see if it's being passed correctly
    useEffect(() => {
        if (userTokenUsage && userTokenUsage.tokenLimit > 0) {
            console.log('✅ ChatWindow - userTokenUsage received:', userTokenUsage);
        } else {
            console.log('⚠️ ChatWindow - userTokenUsage missing or invalid:', userTokenUsage);
        }
    }, [userTokenUsage]);

    const messageRefs = useRef({});

    useEffect(() => {
        if (!activeBookmark || !conversationId) return;
        const key = buildBookmarkKeyFromBookmark(activeBookmark);
        if (!key) return;
        const target = messageRefs.current[key];
        if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "center" });
            target.classList.add("ring-2", "ring-emerald-400", "ring-offset-2");
            const timeout = setTimeout(() => {
                target.classList.remove("ring-2", "ring-emerald-400", "ring-offset-2");
            }, 2000);
            return () => clearTimeout(timeout);
        }
    }, [activeBookmark, conversationId, messages]);
    
    return (
        <div className="h-full overflow-y-auto px-4 py-6 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100 scroll-smooth">
            <div className="max-w-4xl mx-auto space-y-6">
                {messages.map((message, index) => {
                    const messageKey = buildBookmarkKeyFromMessage(conversationId, { ...message, index });
                    const isBookmarked = messageKey ? bookmarkLookup?.get(messageKey) : null;
                    return (
                        <Message
                            key={`message-${messageKey || index}-${message.timestamp}`}
                            ref={(node) => {
                                if (!messageKey) return;
                                if (node) {
                                    messageRefs.current[messageKey] = node;
                                } else {
                                    delete messageRefs.current[messageKey];
                                }
                            }}
                            message={message}
                            index={index}
                            onQuickPrompt={onQuickPrompt}
                            userTokenUsage={userTokenUsage}
                            onBookmarkToggle={onToggleBookmark ? onToggleBookmark : null}
                            isBookmarked={!!isBookmarked}
                            bookmarkBusy={messageKey ? bookmarkBusyKeys.has(messageKey) : false}
                        />
                    );
                })}
                <div ref={messagesEndRef} className="h-4" />
            </div>
        </div>
    );
};

export default ChatWindow;

