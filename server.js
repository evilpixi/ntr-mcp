// Express server for game API and static file serving
import express from 'express';
import { createGameGraph } from './backend/langgraph/gameGraph.js';
import { updateGameState } from './backend/state/gameState.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize LangGraph
const gameGraph = createGameGraph();

// API Routes
app.post('/turn', async (req, res) => {
  try {
    const gameStateFromPhaser = req.body.gameState;

    if (!gameStateFromPhaser) {
      return res.status(400).json({
        error: 'Missing gameState in request body'
      });
    }

    // Update global game state with Phaser's state
    updateGameState(gameStateFromPhaser);

    // Run the LangGraph workflow
    const initialState = {
      gameState: gameStateFromPhaser,
      npcInvolved: null,
      prompt: '',
      llmResponse: null,
      dialogue: null,
      error: null
    };

    console.log('Executing turn with state:', initialState);
    const result = await gameGraph.invoke(initialState);

    // Return the result
    res.json({
      success: true,
      ...result.result
    });

  } catch (error) {
    console.error('Error processing turn:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
      dialogue: '',
      npc: null,
      emotion: 'neutral',
      stats: null
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Game server running on http://localhost:${PORT}`);
  console.log(`API endpoint: POST http://localhost:${PORT}/turn`);
});

