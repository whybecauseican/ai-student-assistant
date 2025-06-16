// import { v4 as uuidv4 } from 'uuid';
import Conversation from '../models/Conversation.js';
// import MessageEmbedding from '../models/MessageEmbedding.js';
import { getRelevantFEUInfo } from '../../services/filesearch.js'; // Adjust path as needed
// import { generateEmbedding } from '../utils/embedding.js'; // Adjust path as needed
import basicModel from '../../services/llm.js';

export const handleChatStream = async (req, res) => {
  const { message, conversationId, fileContent, userId } = req.body;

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

    const newinput = relevantInfo.trim()
      ? input.concat('\n\nAdditional Context Extracted from FEU Database: ' + relevantInfo)
      : input;

    const response = await basicModel.invoke(
      [
        {
          role: "system",
          content: "You are FEUbie, an AI chatbot for FEU community."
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

    // let  conversation= conversationId
    //   ? await Conversation.findOne({ _id: conversationId })
    //   : new Conversation({
    //       userId: userId,
    //       messages: [],
    //       isNewConversation: true,
    //       createdAt: new Date(),
    //     });

    // const messageId = uuidv4();
    // const embedding = await generateEmbedding(message);
    // await new MessageEmbedding({
    //   CONVO_ID: conversation._id,
    //   text: message,
    //   embedding,
    //   timestamp: new Date(),
    //   sender: 'user',
    //   messageId
    // }).save();

    // const responseEmbedding = await generateEmbedding(fullResponse);
    // await new MessageEmbedding({
    //   CONVO_ID: conversation.CONVO_ID,
    //   text: fullResponse,
    //   embedding: responseEmbedding,
    //   timestamp: new Date(),
    //   sender: 'assistant',
    //   messageId: uuidv4()
    // }).save();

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
