// In-memory game state manager

const LOCATIONS = ['bar', 'tables', 'kitchen', 'entrance'];

export function createInitialState() {
  return {
    characters: {
      player: { location: 'bar', name: 'Player' },
      girl: { location: 'bar', name: 'Sakura' },
      npc1: { location: 'tables', name: 'Marcus' },
      npc2: { location: 'kitchen', name: 'Ethan' }
    },
    locations: LOCATIONS,
    turnCount: 0, // Track number of turns (3 turns = 1 day)
    stats: {
      // Only store love from NPCs (no lust)
      npc1_to_girl: { love: 30 },
      npc2_to_girl: { love: 25 },
      // Sakura's feelings
      girl_to_npc1: { love: 10 },
      girl_to_npc2: { love: 8 },
      girl_to_player: { love: 50 },
      lust: 0  // Single lust value for Sakura
    },
    personalities: {
      npc1: { traits: ['bold', 'confident'], jealousy: 40, name: 'Marcus' },
      npc2: { traits: ['shy', 'persistent'], jealousy: 30, name: 'Ethan' },
      girl: { traits: ['kind', 'loyal'], jealousy: 20 }
    },
    shortTermMemory: [], // Array of { npc, dialogue, turn }
    eventHistory: [], // Array of important events: { type, npc, description, turn, location, day, timeOfDay }
    encounters: [], // Array of sexual encounters when lust > 90%
    sakuraData: {
      lust: 0,
      gropeCount: 5,
      sexCount: 17,
      sexTypes: [
        // Sample sex types for testing (9 with Marcus, 8 with Ethan)
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 1, timeOfDay: 'night', location: 'bar' },
        { npc: 'npc1', npcName: 'Marcus', type: 'anal', day: 2, timeOfDay: 'morning', location: 'kitchen' },
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 2, timeOfDay: 'afternoon', location: 'tables' },
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 3, timeOfDay: 'night', location: 'entrance' },
        { npc: 'npc1', npcName: 'Marcus', type: 'anal', day: 3, timeOfDay: 'morning', location: 'bar' },
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 4, timeOfDay: 'afternoon', location: 'kitchen' },
        { npc: 'npc1', npcName: 'Marcus', type: 'anal', day: 4, timeOfDay: 'night', location: 'tables' },
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 5, timeOfDay: 'morning', location: 'entrance' },
        { npc: 'npc1', npcName: 'Marcus', type: 'vaginal', day: 5, timeOfDay: 'afternoon', location: 'bar' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 1, timeOfDay: 'afternoon', location: 'kitchen' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 2, timeOfDay: 'night', location: 'tables' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 3, timeOfDay: 'afternoon', location: 'entrance' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 4, timeOfDay: 'morning', location: 'bar' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 4, timeOfDay: 'night', location: 'kitchen' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 5, timeOfDay: 'morning', location: 'tables' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 5, timeOfDay: 'afternoon', location: 'entrance' },
        { npc: 'npc2', npcName: 'Ethan', type: 'vaginal', day: 5, timeOfDay: 'night', location: 'bar' }
      ],
      encountersByNPC: {
        npc1: 9,  // Marcus encounter count
        npc2: 8   // Ethan encounter count
      },
      gropeByNPC: {
        npc1: 3,  // Marcus grope count
        npc2: 2   // Ethan grope count
      }
    }
  };
}

// Global game state instance
let gameState = createInitialState();

export function getGameState() {
  return gameState;
}

export function updateGameState(newState) {
  gameState = { ...gameState, ...newState };
  return gameState;
}

// Get current day and time of day
// 3 turns = 1 day
// Turn % 3: 0 = morning, 1 = afternoon, 2 = night
export function getCurrentDayAndTime() {
  const day = Math.floor(gameState.turnCount / 3) + 1;
  const timeIndex = gameState.turnCount % 3;
  const timeOfDay = timeIndex === 0 ? 'morning' : timeIndex === 1 ? 'afternoon' : 'night';
  return { day, timeOfDay };
}

// Increment turn count
export function incrementTurnCount() {
  gameState.turnCount = (gameState.turnCount || 0) + 1;
  return gameState.turnCount;
}

export function updateStats(effect) {
  if (!effect || typeof effect !== 'object') {
    return;
  }

  // Multiply lust effects by 3 to make them much stronger
  const lustMultiplier = 3;

  // Apply npc_to_girl effects (only love, no lust)
  if (effect.npc_to_girl) {
    const npcKey = effect.npc;
    if (npcKey === 'npc1') {
      gameState.stats.npc1_to_girl.love = Math.max(0, Math.min(100, 
        gameState.stats.npc1_to_girl.love + (effect.npc_to_girl.love || 0)));
    } else if (npcKey === 'npc2') {
      gameState.stats.npc2_to_girl.love = Math.max(0, Math.min(100, 
        gameState.stats.npc2_to_girl.love + (effect.npc_to_girl.love || 0)));
    }
  }

  // Apply girl_to_npc effects (only love, lust goes to single lust value)
  if (effect.girl_to_npc) {
    const npcKey = effect.npc;
    if (npcKey === 'npc1') {
      gameState.stats.girl_to_npc1.love = Math.max(0, Math.min(100, 
        gameState.stats.girl_to_npc1.love + (effect.girl_to_npc.love || 0)));
    } else if (npcKey === 'npc2') {
      gameState.stats.girl_to_npc2.love = Math.max(0, Math.min(100, 
        gameState.stats.girl_to_npc2.love + (effect.girl_to_npc.love || 0)));
    }
    
    // All lust increases go to the single lust value
    if (effect.girl_to_npc.lust) {
      gameState.stats.lust = Math.max(0, Math.min(100, 
        gameState.stats.lust + (effect.girl_to_npc.lust * lustMultiplier)));
      // Sync to sakuraData
      gameState.sakuraData.lust = gameState.stats.lust;
    }
  }
  
  // Also apply lust from npc_to_girl if present (though NPCs don't have lust towards girl anymore)
  // But if the effect includes lust, add it to Sakura's lust
  if (effect.npc_to_girl && effect.npc_to_girl.lust) {
    gameState.stats.lust = Math.max(0, Math.min(100, 
      gameState.stats.lust + (effect.npc_to_girl.lust * lustMultiplier)));
    // Sync to sakuraData
    gameState.sakuraData.lust = gameState.stats.lust;
  }

  // Always sync lust to sakuraData when stats.lust changes
  if (gameState.stats.lust !== gameState.sakuraData.lust) {
    gameState.sakuraData.lust = gameState.stats.lust;
  }

  return gameState.stats;
}

// Check if sexual encounter should happen (lust > 90%)
// imageKey and aiSexType are optional - used to determine sex type
export function checkSexualEncounter(npc, imageKey = null, aiSexType = null) {
  if (gameState.stats.lust > 90) {
    const { day, timeOfDay } = getCurrentDayAndTime();
    // Prefer AI-provided sexType, fallback to image extraction, never return "unknown"
    let sexType = aiSexType;
    if (!sexType || sexType === 'unknown') {
      sexType = extractSexType(imageKey);
    }
    // If still unknown or empty, use a default descriptive type based on image
    if (!sexType || sexType === 'unknown') {
      if (imageKey) {
        const key = imageKey.toLowerCase();
        if (key.includes('anal')) sexType = 'anal';
        else if (key.includes('vaginal')) sexType = 'vaginal';
        else sexType = 'vaginal'; // Default fallback
      } else {
        sexType = 'vaginal'; // Default fallback
      }
    }
    
    const encounter = {
      npc: npc,
      npcName: gameState.characters[npc].name,
      location: gameState.characters[npc].location,
      turn: Date.now(),
      lust_level: gameState.stats.lust,
      sexType: sexType
    };
    gameState.encounters.push(encounter);
    
    // Update sakuraData
    gameState.sakuraData.sexCount = (gameState.sakuraData.sexCount || 0) + 1;
    gameState.sakuraData.encountersByNPC[npc] = (gameState.sakuraData.encountersByNPC[npc] || 0) + 1;
    gameState.sakuraData.sexTypes.push({
      npc,
      npcName: gameState.characters[npc].name,
      type: sexType,
      day,
      timeOfDay,
      location: gameState.characters[npc].location
    });
    
    // Reset lust to 0 after sex encounter
    gameState.stats.lust = 0;
    gameState.sakuraData.lust = 0;
    
    return encounter;
  }
  return null;
}

export function addToMemory(npc, dialogue) {
  gameState.shortTermMemory.push({
    npc,
    dialogue,
    turn: Date.now()
  });
  
  // Keep only last 5 dialogues
  if (gameState.shortTermMemory.length > 5) {
    gameState.shortTermMemory.shift();
  }
}

export function getShortTermMemory(npc) {
  return gameState.shortTermMemory.filter(m => m.npc === npc);
}

// Add event to history
export function addEvent(type, npc, description, location = null) {
  const { day, timeOfDay } = getCurrentDayAndTime();
  const event = {
    type, // 'dialogue', 'encounter', 'significant_progression', 'grope'
    npc,
    npcName: gameState.characters[npc]?.name || npc,
    description,
    location: location || gameState.characters[npc]?.location,
    turn: Date.now(),
    turnNumber: gameState.eventHistory.length + 1,
    day,
    timeOfDay
  };
  
  gameState.eventHistory.push(event);
  
  // Keep last 50 events (to cover multiple days)
  if (gameState.eventHistory.length > 50) {
    gameState.eventHistory.shift();
  }
  
  return event;
}

// Get event history summary for prompts (lightweight, focused on important events)
export function getEventHistorySummary(npc = null) {
  let events = gameState.eventHistory;
  
  // Filter by NPC if specified
  if (npc) {
    events = events.filter(e => e.npc === npc);
  }
  
  // Get last 10 events max
  const recentEvents = events.slice(-10);
  
  if (recentEvents.length === 0) {
    return 'No significant events have occurred yet.';
  }
  
  let summary = 'Event History (what has happened so far):\n';
  recentEvents.forEach((event, idx) => {
    const eventType = event.type === 'encounter' ? '🔥 SEXUAL ENCOUNTER' : 
                     event.type === 'significant_progression' ? '⭐ Significant' : '💬 Dialogue';
    summary += `${idx + 1}. [${eventType}] ${event.npcName}: ${event.description} (at ${event.location})\n`;
  });
  
  return summary;
}

// Get summary of encounters
export function getEncountersSummary() {
  if (gameState.encounters.length === 0) {
    return 'No sexual encounters have occurred yet.';
  }
  
  let summary = `Sexual Encounters (${gameState.encounters.length} total):\n`;
  gameState.encounters.forEach((enc, idx) => {
    summary += `${idx + 1}. ${enc.npcName} and Sakura at ${enc.location} (Lust: ${enc.lust_level}%)\n`;
  });
  
  return summary;
}

// Get Sakura tracking data
export function getSakuraData() {
  return { ...gameState.sakuraData };
}

// Extract sex type from image key (fallback only, prefer AI-generated)
function extractSexType(imageKey) {
  if (!imageKey) return null;
  const key = imageKey.toLowerCase();
  if (key.includes('anal')) return 'anal';
  if (key.includes('vaginal')) return 'vaginal';
  if (key.includes('pov')) {
    if (key.includes('anal')) return 'anal';
    if (key.includes('vaginal')) return 'vaginal';
  }
  return null; // Don't return "unknown", let caller handle it
}

// Add grope event
export function addGropeEvent(npc, image) {
  const { day, timeOfDay } = getCurrentDayAndTime();
  gameState.sakuraData.gropeCount = (gameState.sakuraData.gropeCount || 0) + 1;
  gameState.sakuraData.gropeByNPC[npc] = (gameState.sakuraData.gropeByNPC[npc] || 0) + 1;
  addEvent('grope', npc, `${gameState.characters[npc]?.name || npc} groped Sakura`, 
    gameState.characters[npc]?.location);
  return gameState.sakuraData.gropeCount;
}

// Get encounter count for specific NPC
export function getEncounterCountForNPC(npc) {
  return gameState.sakuraData.encountersByNPC[npc] || 0;
}

export function resetState() {
  gameState = createInitialState();
  return gameState;
}

