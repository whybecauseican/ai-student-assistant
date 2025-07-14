import { useRef, useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ChatWindow from "../../features/chatbot/components/ChatWindow";
import InputChatBox from "../../features/chatbot/components/ChatInput";
import useChat from "../../features/chatbot/hooks/useChat";
import feutechLogo from "../../assets/images/feutech-logo.png";
import { useAuth } from "../../features/auth/hooks/useAuth";

// const getPersonalizedGreeting = () => {
//     try {
//         const userProfileStr = localStorage.getItem("userProfile");
//         if (userProfileStr) {
//             const userProfile = JSON.parse(userProfileStr);
//             const firstName = userProfile.FIRST_NAME || userProfile.first_name;
//             const lastName = userProfile.LAST_NAME || userProfile.last_name;
//             const email = userProfile.EMAIL || userProfile.email;
//             const id = userProfile.IDENTIFICATION || userProfile.identification;

//             let userType = "user";
//             // Determine if student or faculty based on ID format
//             if (id) {
//                 if (id.startsWith('T')) {
//                     userType = "student";
//                 } else if (id.startsWith('F')) {
//                     userType = "faculty member";
//                 }
//             }

//             if (firstName && lastName) {
//                 return `Hello ${firstName} ${lastName}! I see you're a ${userType} at FEU Tech. How can I assist you today?`;
//             } else if (firstName) {
//                 return `Hello ${firstName}! I see you're a ${userType} at FEU Tech. How can I assist you today?`;
//             }
//         }
//     } catch (error) {
//         console.error("Error getting personalized greeting:", error);
//     }
//     return "Hello! How can I assist you today?";
// };

const Chatbot = () => {
    const location = useLocation();
    const params = new URLSearchParams(location.search);

    const convoIdFromUrl = params.get("convoId");
    const isNewChat = !convoIdFromUrl;

    const messagesEndRef = useRef(null);
    // const [input, setInput] = useState("");

    // const { checkAuthStatus } = useAuth();
    // const navigate = useNavigate();

    //deleted because already a protected route
    // useEffect(() => {
    //     const { isAuthenticated } = checkAuthStatus();

    //     if (!isAuthenticated) {
    //         // Redirect to landing if not authenticated
    //         navigate("/");
    //         return;
    //     }

    //     const profile = localStorage.getItem("userProfile");
    //     if (!profile) {
    //         console.warn("⚠️ No user profile found in session.");
    //         navigate("/");
    //         return;
    //     }
    // }, [navigate, checkAuthStatus]);

    // useEffect(() => {
        
    // }, [navigate]);
    // const {
    //     messages,
    //     setMessages,
    //     handleSendMessage,
    //     currentConvoId,
    //     setCurrentConvoId,
    //     conversationStartTime,
    //     isLoading,
    //     submitInput,
    // } = useChat(convoIdFromUrl);


    const {
        messages,
        currentConvoId,
        conversationStartTime,
        isLoading,
        submitInput,
    } = useChat(convoIdFromUrl);

    // const handleStreamingResponse = (response) => {
    //     if (!response) return;

    //     switch (response.type) {
    //         case 'message':
    //             // Immediately add the user's message
    //             setMessages(prev => [...prev, response.message]);
    //             break;

    //         case 'token':
    //             setMessages(prev => {
    //                 const newMessages = [...prev];

    //                 // Remove any loading messages
    //                 const messagesWithoutLoading = newMessages.filter(msg => !msg.loading);

    //                 // Find the last bot message or create a new one
    //                 const lastBotMessageIndex = messagesWithoutLoading.findLastIndex(msg => msg.sender === 'bot');

    //                 if (lastBotMessageIndex !== -1 && messagesWithoutLoading[lastBotMessageIndex].text === response.fullResponse) {
    //                     // If the last bot message exists and has the same content, no need to update
    //                     return messagesWithoutLoading;
    //                 }

    //                 if (lastBotMessageIndex === messagesWithoutLoading.length - 1) {
    //                     // Update existing bot message
    //                     messagesWithoutLoading[lastBotMessageIndex].text = response.fullResponse;
    //                 } else {
    //                     // Add new bot message
    //                     messagesWithoutLoading.push({
    //                         sender: 'bot',
    //                         text: response.fullResponse,
    //                         timestamp: new Date()
    //                     });
    //                 }

    //                 return messagesWithoutLoading;
    //             });
    //             break;

    //         case 'loading':
    //             setMessages(prev => {
    //                 // Remove any existing loading messages
    //                 const messagesWithoutLoading = prev.filter(msg => !msg.loading);

    //                 if (response.loading) {
    //                     // Add new loading message
    //                     return [...messagesWithoutLoading, {
    //                         sender: 'bot',
    //                         loading: true,
    //                         timestamp: new Date()
    //                     }];
    //                 }
    //                 return messagesWithoutLoading;
    //             });
    //             break;

    //         case 'complete':
    //             if (response.data?.conversationId) {
    //                 setCurrentConvoId?.(response.data.conversationId);
    //                 setInput(""); // Clear input after message is complete

    //                 // Remove loading message when complete
    //                 setMessages(prev => prev.filter(msg => !msg.loading));
    //             }
    //             break;

    //         case 'error':
    //             setMessages(prev => {
    //                 const messagesWithoutLoading = prev.filter(msg => !msg.loading);

    //                 return [
    //                     ...messagesWithoutLoading,
    //                     {
    //                         sender: 'bot',
    //                         text: response.error || "An unexpected error occurred.",
    //                         error: true,
    //                         timestamp: new Date()
    //                     }
    //                 ];
    //             });
    //             break;
    //     }
    // };

    //scroll to end of messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <div className="flex flex-col flex-1 justify-between py-12 relative bg-[#F6F7FB] w-full h-full">
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none" style={{ top: "-50px" }}>
                <img src={feutechLogo} alt="FEU Tech" className="w-2/5" />
            </div>

            {/* popup when continuing conversation */}
            {!isNewChat && currentConvoId && conversationStartTime && (
                <div className="text-center text-gray-600 mb-4 font-medium">
                    <p>Continuing conversation with Feubie...</p>
                    <p className="text-sm">Started on {new Date(conversationStartTime).toLocaleString()}</p>
                </div>
            )}

            <ChatWindow
                // messages={messages.length ? messages : [{ text: getPersonalizedGreeting(), sender: "bot" }]}
                messages={messages.length ? messages : [{ text: "Hello! How can I assist you today?", sender: "bot" }]}
                messagesEndRef={messagesEndRef}
            />

            <InputChatBox
                // input={input}
                // setInput={setInput}'
                isLoading={isLoading}
                submitInput={submitInput}
            // handleSendMessage={handleSendMessage}
            // onStreamingResponse={handleStreamingResponse}
            // currentConvoId={currentConvoId}
            />
        </div>
    );
};

export default Chatbot;
