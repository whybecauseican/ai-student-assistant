
export const fetchChatHistory = async () => {
  try {

    const response = await fetch(`/api/chat/chat-history`);
    if (!response.ok) {
      throw new Error('Failed to fetch chat history');
    }
    return response.json();
  } catch (error) {
    console.error('Error fetching chat history:', error);
    throw error;
  }
};

export const deleteConversation = async (convoId) => {
  try {
    const response = await fetch(`/api/chat/chat-history/${convoId}/delete`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      credentials: 'include'
    });

    // console.log('Delete response:', {
    //   status: response.status,
    //   statusText: response.statusText,
    //   ok: response.ok
    // });

    if (!response.ok) {
      let errorMessage;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || 'Failed to delete conversation';
      } catch (e) {
        errorMessage = `Server returned ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const result = await response.json();
    // console.log('Delete success:', result);
    return result;
  } catch (error) {
    console.error('Error in deleteConversation:', error);
    throw error;
  }
};