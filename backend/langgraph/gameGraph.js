// LangGraph state machine for game turn orchestration
import { StateGraph, START, END, Annotation } from '@langchain/langgraph';
import { getGameState, updateStats, addToMemory, getShortTermMemory, checkSexualEncounter, addEvent, addGropeEvent, incrementTurnCount, getCurrentDayAndTime, getSakuraData } from '../state/gameState.js';
import { buildCourtshipPrompt } from '../prompts/courtshipPrompt.js';
import { callOllama } from '../mcp/ollamaClient.js';

// Define the state schema using Annotation.Root()
const GameStateAnnotation = Annotation.Root({
  gameState: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  }),
  npcInvolved: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  }),
  prompt: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => ''
  }),
  llmResponse: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  }),
  dialogue: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  }),
  error: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  }),
  result: Annotation({
    reducer: (x, y) => y ?? x,
    default: () => null
  })
});

// Node: startTurn
async function startTurn(state) {
  console.log('Starting turn with game state:', state.gameState);
  
  if (!state.gameState || !state.gameState.characters) {
    return {
      error: 'Invalid game state: missing characters',
      npcInvolved: null
    };
  }

  return {
    npcInvolved: null,
    error: null
  };
}

// Node: checkIfAlone
async function checkIfAlone(state) {
  const { gameState } = state;
  const { characters } = gameState;

  // Check girl's location
  const girlLocation = characters.girl.location;
  const playerLocation = characters.player.location;

  // If player is with girl, no courtship
  if (girlLocation === playerLocation) {
    console.log('Player is with girl, no courtship');
    return {
      npcInvolved: null,
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      }
    };
  }

  // Check if NPC1 is alone with girl
  if (characters.npc1.location === girlLocation) {
    console.log(`${characters.npc1.name} is alone with ${characters.girl.name}`);
    return {
      npcInvolved: 'npc1'
    };
  }

  // Check if NPC2 is alone with girl
  if (characters.npc2.location === girlLocation) {
    console.log(`${characters.npc2.name} is alone with ${characters.girl.name}`);
    return {
      npcInvolved: 'npc2'
    };
  }

  // Girl is alone or with no NPCs
  console.log(`${characters.girl.name} is not alone with any NPC`);
  return {
    npcInvolved: null,
    dialogue: {
      text: '',
      npc: null,
      emotion: 'neutral'
    }
  };
}

// Node: buildPrompt
async function buildPrompt(state) {
  const { gameState, npcInvolved } = state;

  if (!npcInvolved) {
    return {
      prompt: '',
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      }
    };
  }

  const shortTermMemory = getShortTermMemory(npcInvolved);
  const prompt = buildCourtshipPrompt(npcInvolved, gameState, shortTermMemory);

  return {
    prompt
  };
}

// Node: callLLM
async function callLLM(state) {
  const { prompt, npcInvolved } = state;

  if (!prompt || !npcInvolved) {
    return {
      llmResponse: null,
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      }
    };
  }

  try {
    console.log('Calling LLM with prompt...');
    const response = await callOllama(prompt);
    console.log('LLM response:', response);

    return {
      llmResponse: response,
      error: null
    };
  } catch (error) {
    console.error('Error calling LLM:', error);
    return {
      llmResponse: null,
      error: error.message || 'Failed to call LLM'
    };
  }
}

// Node: validateResponse
async function validateResponse(state) {
  const { llmResponse, npcInvolved } = state;

  if (!llmResponse) {
    return {
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      },
      error: 'No LLM response received'
    };
  }

  // Validate required fields
  if (!llmResponse.text || typeof llmResponse.text !== 'string') {
    return {
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      },
      error: 'Invalid LLM response: missing or invalid text field'
    };
  }

  if (!llmResponse.emotion || typeof llmResponse.emotion !== 'string') {
    return {
      dialogue: {
        text: '',
        npc: null,
        emotion: 'neutral'
      },
      error: 'Invalid LLM response: missing or invalid emotion field'
    };
  }

  // Validate and sanitize effect values
  const effect = llmResponse.effect || {};
  const npcToGirl = effect.npc_to_girl || {};
  const girlToNpc = effect.girl_to_npc || {};

  // Clamp values to safe ranges (allow higher lust values 5-15)
  // npc_to_girl only has love (no lust)
  // girl_to_npc has love and lust, but lust goes to Sakura's single lust value
  const safeEffect = {
    npc: npcInvolved,
    npc_to_girl: {
      love: Math.max(-5, Math.min(10, Number(npcToGirl.love) || 0))
      // No lust for npc_to_girl
    },
    girl_to_npc: {
      love: Math.max(-5, Math.min(10, Number(girlToNpc.love) || 0)),
      lust: Math.max(5, Math.min(15, Number(girlToNpc.lust) || 5))  // Lust should be 5-15 for strong effects
    }
  };

  // Sanitize text (basic safety)
  const safeText = llmResponse.text.substring(0, 500).trim();
  
  // Sanitize Sakura's response if present (optional field)
  const sakuraResponse = llmResponse.sakuraResponse;
  const safeSakuraResponse = sakuraResponse && typeof sakuraResponse === 'string' 
    ? sakuraResponse.substring(0, 500).trim() 
    : null;

  // Sanitize sexType if present (optional, for sex encounters)
  const sexType = llmResponse.sexType;
  const safeSexType = sexType && typeof sexType === 'string' 
    ? sexType.substring(0, 50).trim().toLowerCase() 
    : null;

  // Validate and sanitize image key
  const validImageKeys = ['normal', 'romantic', 'shy_molesting', 'shy_double_molesting', 
                          'shy_pov_anal', 'shy_pov_vaginal', 'bold_molesting', 
                          'bold_anal', 'unloyal_pov_vaginal'];
  const requestedImage = llmResponse.image || 'normal';
  const safeImageKey = validImageKeys.includes(requestedImage) ? requestedImage : 'normal';

  return {
    dialogue: {
      text: safeText,
      sakuraResponse: safeSakuraResponse, // Optional, can be null
      sexType: safeSexType, // Optional, AI-generated sex type for encounters
      npc: npcInvolved,
      emotion: llmResponse.emotion.substring(0, 50).trim(),
      image: safeImageKey,
      effect: safeEffect
    },
    error: null
  };
}

// Node: updateStats
async function updateStatsNode(state) {
  const { dialogue, gameState } = state;

  if (!dialogue || !dialogue.effect || !dialogue.npc) {
    return {};
  }

  try {
    const updatedStats = updateStats(dialogue.effect);
    addToMemory(dialogue.npc, dialogue.text);

    // Add dialogue event to history
    addEvent('dialogue', dialogue.npc, dialogue.text, gameState.characters[dialogue.npc]?.location);

    // Check for grope events (lust 40-70% with molesting images)
    const currentLust = updatedStats.lust || 0;
    const imageKey = dialogue.image || '';
    const isMolestingImage = imageKey.includes('molesting');
    
    if (currentLust >= 40 && currentLust <= 70 && isMolestingImage) {
      // This is a grope event
      addGropeEvent(dialogue.npc, imageKey);
      console.log(`👋 Grope event: ${gameState.characters[dialogue.npc].name} groped Sakura`);
    }

    // Check if sexual encounter should happen (lust > 90%)
    // Use AI-provided sexType if available, otherwise extract from image
    const sexType = dialogue.sexType || null;
    const encounter = checkSexualEncounter(dialogue.npc, dialogue.image, sexType);
    
    if (encounter) {
      console.log(`🔥 Sexual encounter triggered! ${gameState.characters[dialogue.npc].name} and Sakura at ${encounter.location} (Type: ${encounter.sexType})`);
      // Add encounter to event history
      addEvent('encounter', dialogue.npc, 
        `Sexual encounter occurred between ${encounter.npcName} and Sakura (${encounter.sexType})`, 
        encounter.location);
    }

    // Check for significant progression (lust jumps)
    const lustIncrease = dialogue.effect.girl_to_npc?.lust * 3; // Account for multiplier
    if (lustIncrease >= 15) {
      addEvent('significant_progression', dialogue.npc,
        `Major lust increase - Sakura became significantly more aroused`,
        gameState.characters[dialogue.npc]?.location);
    }

    return {
      gameState: {
        ...gameState,
        stats: updatedStats
      },
      encounter: encounter || null
    };
  } catch (error) {
    console.error('Error updating stats:', error);
    return {
      error: `Failed to update stats: ${error.message}`
    };
  }
}

// Node: endTurn
async function endTurn(state) {
  const { dialogue, gameState, encounter } = state;

  // Increment turn count (3 turns = 1 day)
  incrementTurnCount();
  const { day, timeOfDay } = getCurrentDayAndTime();
  const sakuraData = getSakuraData();

  // Handle case where no courtship occurred (dialogue might be null)
  const dialogueText = dialogue?.text || '';
  const sakuraResponse = dialogue?.sakuraResponse || null;
  const npc = dialogue?.npc || null;
  const emotion = dialogue?.emotion || 'neutral';
  const imageKey = dialogue?.image || 'normal';
  const sexType = dialogue?.sexType || null;

  // Image selection logic:
  // - For sex encounters: use sex images (anal/vaginal) based on sexType
  // - For grope events: use molesting images (already selected by AI)
  // - For normal dialogue: use AI-selected image
  let finalImageKey = imageKey;
  if (encounter) {
    // Sex encounter - use sex images, not molesting
    const sexTypeLower = sexType ? sexType.toLowerCase() : null;
    if (sexTypeLower && sexTypeLower.includes('anal')) {
      finalImageKey = 'bold_anal';
    } else if (sexTypeLower && sexTypeLower.includes('vaginal')) {
      finalImageKey = 'unloyal_pov_vaginal';
    } else if (imageKey && (imageKey.includes('anal') || imageKey.includes('vaginal'))) {
      // Use AI-selected sex image if it's already a sex image
      finalImageKey = imageKey;
    } else {
      // Default to vaginal for sex encounters
      finalImageKey = 'unloyal_pov_vaginal';
    }
  } else if (imageKey && imageKey.includes('molesting')) {
    // Grope event - keep molesting images (AI already selected correctly)
    finalImageKey = imageKey;
  } else {
    // Normal dialogue - use AI-selected image
    finalImageKey = imageKey;
  }

  // Get event history for frontend
  const currentState = getGameState();

  return {
    result: {
      dialogue: dialogueText,
      sakuraResponse: sakuraResponse,
      npc: npc,
      emotion: emotion,
      image: finalImageKey,
      stats: gameState?.stats || null,
      encounter: encounter || null,  // Sexual encounter info if lust > 90%
      sakuraData: sakuraData,
      day: day,
      timeOfDay: timeOfDay,
      eventHistory: currentState?.eventHistory || [],  // Event history for frontend
      error: state.error || null
    }
  };
}

// Conditional routing function
function shouldContinue(state) {
  return state.npcInvolved ? 'buildPrompt' : 'endTurn';
}

// Build the graph
export function createGameGraph() {
  const workflow = new StateGraph(GameStateAnnotation);

  // Add nodes
  workflow.addNode('startTurn', startTurn);
  workflow.addNode('checkIfAlone', checkIfAlone);
  workflow.addNode('buildPrompt', buildPrompt);
  workflow.addNode('callLLM', callLLM);
  workflow.addNode('validateResponse', validateResponse);
  workflow.addNode('updateStats', updateStatsNode);
  workflow.addNode('endTurn', endTurn);

  // Define edges
  workflow.addEdge(START, 'startTurn');
  workflow.addEdge('startTurn', 'checkIfAlone');
  
  // Conditional: if NPC involved, continue; otherwise end
  workflow.addConditionalEdges(
    'checkIfAlone',
    shouldContinue
  );

  workflow.addEdge('buildPrompt', 'callLLM');
  workflow.addEdge('callLLM', 'validateResponse');
  workflow.addEdge('validateResponse', 'updateStats');
  workflow.addEdge('updateStats', 'endTurn');
  workflow.addEdge('endTurn', END);

  return workflow.compile();
}

