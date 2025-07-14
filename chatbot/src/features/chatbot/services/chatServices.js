// import { API_ENDPOINTS } from '../../../config/api.js';

export const getChatHistory = async (convoId) => {
    try {
        const response = await fetch(`/api/chat/chat-history/${convoId}`);
        if (!response.ok) {
            throw new Error("Failed to fetch chat history");
        }
        return response.json();
    } catch (error) {
        console.error("Chat history fetch error:", error);
        throw error;
    }
};

// export const sendMessage = async ({ message, conversationId, fileContent }) => {
//     const maxRetries = 3;
//     const timeout = 30000; // 30 seconds timeout
//     const baseDelay = 1000; // Start with 1 second delay

//     const fetchWithTimeout = async (retryCount = 0) => {
//         try {
//             console.log('Sending message:', { message, conversationId, fileContent });
//             const controller = new AbortController();
//             const timeoutId = setTimeout(() => controller.abort(), timeout);

//             const response = await fetch(API_ENDPOINTS.CHAT, {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json',
//                 },
//                 body: JSON.stringify({ message, conversationId, fileContent }),
//                 signal: controller.signal
//             });

//             clearTimeout(timeoutId);

//             if (!response.ok) {
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();
//             console.log('Response received:', data);
//             return data;
//         } catch (error) {
//             if (error.name === 'AbortError') {
//                 throw new Error('Request timed out. Please try again.');
//             }

//             if (error.message.includes('Failed to fetch') && retryCount < maxRetries) {
//                 const delay = baseDelay * Math.pow(2, retryCount);
//                 console.log(`Retrying in ${delay}ms... (Attempt ${retryCount + 1}/${maxRetries})`);
//                 await new Promise(resolve => setTimeout(resolve, delay));
//                 return fetchWithTimeout(retryCount + 1);
//             }

//             throw error;
//         }
//     };

//     try {
//         return await fetchWithTimeout();
//     } catch (error) {
//         console.error('Error sending message:', error);
//         throw new Error(
//             error.message === 'Failed to fetch'
//                 ? 'Unable to connect to the server. Please check your internet connection.'
//                 : error.message
//         );
//     }
// };

export const sendMessage = async ({ message, conversationID }) => {

    const payload = {
        message,
        conversationId: conversationID || undefined,
        isNewChat: !conversationID
    };

    const response = await fetch('/api/chat/chat-stream', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
            // 'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
    });

    return response; // Return response so caller can handle it
}


