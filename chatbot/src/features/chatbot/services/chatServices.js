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

export const getPersonalizedGreeting = async () => {
    try {
        const response = await fetch('/api/chat/greeting', {
            credentials: 'include'
        });
        if (!response.ok) {
            throw new Error("Failed to fetch personalized greeting");
        }
        const data = await response.json();
        return {
            greeting: data.greeting,
            userTokenUsage: data.userTokenUsage || null
        };
    } catch (error) {
        console.error("Greeting fetch error:", error);
        // Return default greeting on error
        return {
            greeting: "Hello! 👋 I'm your AI assistant. How can I help you today?",
            userTokenUsage: null
        };
    }
};

export const getAcademicCalendarIntro = async () => {
    try {
        const response = await fetch('/api/chat/academic-calendar-intro', {
            credentials: 'include'
        });
        if (!response.ok) {
            throw new Error("Failed to fetch academic calendar intro");
        }
        const data = await response.json();
        return data?.message;
    } catch (error) {
        console.error("Academic calendar intro fetch error:", error);
        return null;
    }
};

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


