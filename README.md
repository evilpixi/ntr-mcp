# NTR Game Prototype - Phaser + LangGraph + Ollama

A turn-based game prototype featuring Phaser frontend, Express backend, and LangGraph orchestrating game turns with Ollama via MCP.

## Project Structure

```
ntr-mcp/
├── server.js                 # Express server entry point
├── backend/
│   ├── langgraph/
│   │   └── gameGraph.js      # LangGraph state machine
│   ├── state/
│   │   └── gameState.js      # Game state management
│   ├── mcp/
│   │   └── ollamaClient.js   # MCP client for Ollama
│   └── prompts/
│       └── courtshipPrompt.js # Prompt builder
└── public/                   # Frontend (Phaser)
    ├── index.html
    └── js/
        ├── game.js           # Phaser game scene
        └── api.js            # API client
```

## Setup Instructions

### 1. Create Directory Structure

Create these directories manually:
- `backend/langgraph/`
- `backend/state/`
- `backend/mcp/`
- `backend/prompts/`
- `public/js/`
- `public/assets/`

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Edit `.env` file with your Ollama configuration:

```
OLLAMA_HOST=localhost
OLLAMA_PORT=11434
OLLAMA_MODEL=llama3.2
```

**Configuration Details:**
- `OLLAMA_HOST`: Host where Ollama is running (default: localhost)
- `OLLAMA_PORT`: Port where Ollama API is running (default: 11434 - Ollama's default port)
- `OLLAMA_MODEL`: The Ollama model to use (e.g., llama3.2, mistral, llama3.1, etc.)

**Important:** 
1. Make sure Ollama is installed and running (`ollama serve`)
2. Make sure you have the model downloaded (`ollama pull llama3.2` or your chosen model)
3. The API will be available at `http://localhost:11434/api/generate`

### 4. Start the Server

```bash
npm start
```

The server will run on `http://localhost:3000`

### 5. Access the Game

Open `http://localhost:3000` in your browser.

## Game Mechanics

### Characters
- **Player**: The main character (blue)
- **Girl**: Player's partner (pink)
- **NPC1**: Rival character (orange)
- **NPC2**: Rival character (green)

### Locations
- Bar
- Tables
- Kitchen
- Entrance

### Gameplay
- Each turn, characters can be at any of the 4 locations
- If the girl is alone with an NPC (and player is not present), the NPC will attempt to court her
- Courtship generates dynamic dialogue via Ollama LLM
- Dialogue affects relationship stats (love, lust) between characters

## API Endpoints

### POST /turn
Processes a game turn.

**Request:**
```json
{
  "gameState": {
    "characters": {
      "player": { "location": "bar", "name": "Player" },
      "girl": { "location": "bar", "name": "Girl" },
      "npc1": { "location": "tables", "name": "NPC1" },
      "npc2": { "location": "kitchen", "name": "NPC2" }
    },
    "stats": { ... },
    "personalities": { ... }
  }
}
```

**Response:**
```json
{
  "success": true,
  "dialogue": "Generated dialogue text",
  "npc": "npc1",
  "emotion": "confident",
  "stats": { ... }
}
```

## LangGraph Flow

1. **startTurn**: Validates game state
2. **checkIfAlone**: Checks if girl is alone with an NPC
3. **buildPrompt**: Constructs prompt with stats and memory
4. **callLLM**: Calls Ollama via MCP
5. **validateResponse**: Validates and sanitizes LLM response
6. **updateStats**: Applies stat changes
7. **endTurn**: Returns result to Phaser

## Notes

- The LangGraph API usage may need adjustment based on the actual `@langchain/langgraph` version
- MCP client setup requires proper Ollama MCP server configuration
- Game state is stored in-memory (resets on server restart)
- Short-term memory keeps last 5 dialogues per NPC

## Development

Run with auto-reload:
```bash
npm run dev
```

