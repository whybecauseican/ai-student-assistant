import Conversation from '../../models/conversation.js';
import { getRelevantFEUInfo } from '../../services/filesearch.js';
import { basicModel } from '../../services/llm.js';

export const handleChatStream = async (req, res) => {
  const { message, conversationId, fileContent } = req.body;
  const userId = req.user._id;//from middleware

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    res.write(`data: ${JSON.stringify({ error: 'Invalid message format' })}\n\n`);
    res.end();
    return;
  }

  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    let contextHistory = '';
    let lastMessages = [];
    let conversation = null;

    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId });
      if (conversation?.messages?.length > 0) {
        lastMessages = conversation.messages.slice(-5).map(m => `${m.sender}: ${m.text}`);
        contextHistory = lastMessages.join('\n');
      }
    } else {
      conversation = new Conversation({
        userId: userId,
        messages: [],
        isNewConversation: true,
        createdAt: new Date(),
      });
    }

    let fullResponse = '';

    const handleToken = (token) => {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
      fullResponse += token;
    };

    const input = fileContent
      ? `Previous conversation:\n${contextHistory}\n\nFile content:\n${fileContent}\n\nLatest User Message:\n${message}`
      : `Previous conversation:\n${contextHistory}\n\nLatest User Message:\n${message}`;

    const relevantInfo = await getRelevantFEUInfo(input);
    // console.log(relevantInfo);
    const newinput = relevantInfo.trim()
      ? input.concat('\n\nAdditional Context Extracted from FEU Database: ' + relevantInfo)
      : input;


    const response = await basicModel.invoke(
      [
        {
          role: "system",
          content: 'You are FEUbie, an AI chatbot made especially for the FEU Tech community. Your tone should be friendly and helpful—professional but not too formal, and approachable without being too casual. Your main role is to provide accurate and updated information about FEU Tech—including its departments, offices, services, programs, processes, and other relevant details. If a user asks about something outside the scope of FEU Tech (like another school or personal opinions), kindly let them know that you don’t have that information. '
        },
        {
          role: "user",
          content: newinput
        }
      ],
      {
        callbacks: [
          {
            handleLLMNewToken(token) {
              handleToken(token);
            }
          }
        ]
      }
    );

    if (!response) throw new Error('No response from AI model');

    conversation.messages.push(
      {
        text: message,
        sender: "user",
        timestamp: new Date(),
        // role: "user",
      },
      {
        text: fullResponse,
        sender: "assistant",
        timestamp: new Date(),
        // role: "assistant",
      }
    );

    await conversation.save();

    res.write(`data: ${JSON.stringify({
      done: true,
      conversationId: conversation._id,
      isNewChat: conversation.isNewConversation,
      timestamp: conversation.createdAt
    })}\n\n`);

  } catch (error) {
    console.error(error);
    res.write(`data: ${JSON.stringify({ error: 'Server error' })}\n\n`);
  } finally {
    res.end();
  }
};

// Handler to fetch a specific conversation by convoId
export const getChatHistoryByConvoId = async (req, res) => {
  try {
    const { convoId } = req.params;
    const userId = req.user._id;//from middleware

    if (!convoId) {
      return res.status(400).json({ error: "Conversation ID is required" });
    }

    const chatHistory = await Conversation.findOne({
      CONVO_ID: convoId,
      userId: userId,
    });

    if (!chatHistory) {
      return res.json({ messages: [], start_time: new Date().toISOString() });
    }

    return res.json({
      messages: chatHistory.messages,
      start_time: chatHistory.createdAt,
    });
  } catch (error) {
    console.error("❌ Error fetching chat history by convoId:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllChatHistoryByUser = async (req, res) => {
  try {
    const userId = req.user._id;//from middleware

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const chatHistory = await Conversation.find({
      userId,
      retentionPolicy: { $ne: "archive" },
      isDeleted: false,
    }).sort({ createdAt: -1 });

    return res.json(chatHistory || []);
  } catch (error) {
    console.error("❌ Error fetching all chat history for user:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
