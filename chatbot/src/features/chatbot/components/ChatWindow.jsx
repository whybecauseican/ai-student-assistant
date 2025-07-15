// components/ChatWindow.jsx

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
// import LoadingAnimation from "../../../components/LoadingAnimation";
import { File, ExternalLink, Search } from "lucide-react";
import tempLogo from "../../../assets/images/logo.png";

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
    a: ({ node, ...props }) => (
        <a
            {...props}
            className="text-[#3B7355] hover:text-[#2A5640] underline flex items-center gap-1 break-all"
            target="_blank"
            rel="noopener noreferrer"
        >
            {props.children}
            <ExternalLink className="w-3 h-3 inline" />
        </a>
    ),
};

const WebSearchResults = ({ results }) => {
    if (!results) return null;

    return (
        <div className="mt-4 p-4 bg-[#F6F7FB] rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-3 text-[#3B7355]">
                <Search className="w-5 h-5" />
                <h3 className="font-medium">Web Search Results</h3>
            </div>

            {results.abstract && (
                <div className="mb-3">
                    <p className="text-gray-700">{results.abstract}</p>
                </div>
            )}

            {results.relatedTopics && results.relatedTopics.length > 0 && (
                <div>
                    <h4 className="font-medium text-gray-700 mb-2">Related Topics:</h4>
                    <ul className="list-disc pl-5 space-y-1">
                        {results.relatedTopics.slice(0, 3).map((topic, index) => (
                            <li key={index} className="text-gray-600">{topic.Text}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const Message = ({ message }) => {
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

    return (
        <div className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
            {message.sender === "bot" && (
                <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center mt-1 mr-2 flex-shrink-0 bg-gray-transparent">
                    {/* <span className="font-bold text-xs text-green-300">Test</span> */}
                    <img
                        src={tempLogo}
                        alt="Bot Avatar"
                        className="w-full h-full object-cover"
                    />
                </div>
            )}
            {message.loading ? (
                <div className="flex items-center space-x-2 bg-white rounded-lg px-4 py-2 max-w-[85%]">
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"></div>
                </div>
            ) : (
                <div
                    className={`rounded-lg px-4 py-2 max-w-[85%] break-words ${message.sender === "user"
                        ? "bg-[#3B7355] text-white"
                        : "bg-white text-gray-800 shadow-md"
                        } ${message.isUploading ? "opacity-50" : ""}`}
                >
                    {/* {message.fileName && (
                        <div className="flex items-center gap-2 mb-2 p-2 bg-gray-100 rounded">
                            <File className="w-4 h-4" />
                            <span className="text-sm font-medium">{message.fileName}</span>
                        </div>
                    )} */}
                    <div className={message.sender === "user" ? "text-white" : "text-gray-800"}>
                        {(message.format === 'markdown' || message.sender === "bot") ? (
                            <div className="prose dark:prose-invert max-w-none overflow-x-auto">
                                <ReactMarkdown
                                    components={markdownComponents}
                                    remarkPlugins={[remarkGfm]}
                                >
                                    {text}
                                </ReactMarkdown>
                                {message.webResults && <WebSearchResults results={message.webResults} />}
                            </div>
                        ) : (
                            <p className="break-words whitespace-pre-wrap">{message.text}</p>
                        )}
                    </div>
                    {/* {message.fileContent && (
                        <div className="mt-2 p-2 bg-gray-100 rounded text-sm text-gray-700">
                            <p className="font-medium">File Content:</p>
                            <p className="mt-1">{message.fileContent}</p>
                        </div>
                    )} */}
                </div>
            )}
        </div>
    );
};

const ChatWindow = ({ messages, messagesEndRef }) => {
    return (
        <div className="flex-1 overflow-y-auto px-4 py-2">
            <div className="max-w-6xl mx-auto space-y-4">
                {messages.map((message, index) => (
                    <Message key={index} message={message} />
                ))}
                <div ref={messagesEndRef} />
            </div>
        </div>
    );
};

export default ChatWindow;

