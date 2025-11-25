import { useState, useEffect } from "react";
import { fetchChatHistory } from "../services/chatHistoryService";
// import { useNavigate } from "react-router-dom";

export const useChatHistory = () => {
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  // const navigate = useNavigate();

  const loadChatHistory = async () => {
    setIsLoading(true); // Move this here

    try {
      const data = await fetchChatHistory();
      setChatHistory(data || []); // Handle empty data gracefully
    } catch (err) {
      console.error("Error loading chat history:", err);
      setError("Unable to load chat history. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadChatHistory();
  }, []);

  const refetchChatHistory = () => {
    loadChatHistory();
  };

  return { chatHistory, isLoading, error, refetchChatHistory, setChatHistory };
};
