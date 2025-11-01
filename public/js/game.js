// Phaser game scene and client-side state management
import { makeTurn } from './api.js';

const LOCATIONS = ['bar', 'tables', 'kitchen', 'entrance'];
const COLORS = {
  player: 0x4a9eff,
  girl: 0xff6b9d,
  npc1: 0xffaa44,
  npc2: 0x44ffaa
};

// Available maid images based on situation
const MAID_IMAGES = {
  normal: 'assets/maid/maid-normal.png',
  romantic: 'assets/maid/maid-romantic.png',
  shy_molesting: 'assets/maid/maid-shy-molesting.png',
  shy_double_molesting: 'assets/maid/maid-shy-double-molesting.png',
  shy_pov_anal: 'assets/maid/maid-shy-pov-anal.png',
  shy_pov_vaginal: 'assets/maid/maid-shy-pov-vaginal.png',
  bold_molesting: 'assets/maid/maid-bold-molesting.png',
  bold_anal: 'assets/maid/maid-bold-anal.png',
  unloyal_pov_vaginal: 'assets/maid/maid-unloyal-pov-vaginal.png'
};

// Function to change maid image
function changeMaidImage(imageKey) {
  const maidImage = document.getElementById('maid-image');
  const imagePath = MAID_IMAGES[imageKey] || MAID_IMAGES.normal;
  
  if (maidImage && imagePath) {
    maidImage.src = imagePath;
    maidImage.style.opacity = '0';
    
    // Fade in effect
    setTimeout(() => {
      maidImage.style.transition = 'opacity 0.5s';
      maidImage.style.opacity = '1';
    }, 50);
  }
}

// Game state
let gameState = {
  characters: {
    player: { location: 'bar', name: 'Player' },
    girl: { location: 'bar', name: 'Sakura' },
    npc1: { location: 'tables', name: 'Marcus' },
    npc2: { location: 'kitchen', name: 'Ethan' }
  },
  locations: LOCATIONS,
  stats: {
    npc1_to_girl: { love: 30 },
    npc2_to_girl: { love: 25 },
    girl_to_npc1: { love: 10 },
    girl_to_npc2: { love: 8 },
    girl_to_player: { love: 50 },
    lust: 0
  },
  personalities: {
    npc1: { traits: ['bold', 'confident'], jealousy: 40 },
    npc2: { traits: ['shy', 'persistent'], jealousy: 30 },
    girl: { traits: ['kind', 'loyal'], jealousy: 20 }
  },
  shortTermMemory: [],
  sakuraData: {
    lust: 0,
    gropeCount: 5,
    sexCount: 17,
    sexTypes: [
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
      npc1: 9,
      npc2: 8
    },
    gropeByNPC: {
      npc1: 3,
      npc2: 2
    }
  },
  day: 1,
  timeOfDay: 'morning'
};

// Turn state
let selectedLocation = null;
let turnInProgress = false;

// Phaser config - much larger size
const config = {
  type: Phaser.AUTO,
  width: 900,
  height: 700,
  parent: 'phaser-game',
  backgroundColor: '#2a2a2a',
  scene: {
    create: createScene,
    update: updateScene
  }
};

let locationBoxes = {};
let characterSprites = {};
let sceneInstance = null;

function createScene() {
  sceneInstance = this;
  const { width, height } = this.scale;

  // Create location boxes - much larger, use most of the canvas space
  // Rooms arranged in a 2x2 grid taking up most of the canvas
  const roomWidth = width * 0.42;
  const roomHeight = height * 0.42;
  const margin = width * 0.04;
  
  const locations = [
    { name: 'bar', x: margin + roomWidth * 0.5, y: margin + roomHeight * 0.5 },
    { name: 'tables', x: width - margin - roomWidth * 0.5, y: margin + roomHeight * 0.5 },
    { name: 'kitchen', x: margin + roomWidth * 0.5, y: height - margin - roomHeight * 0.5 },
    { name: 'entrance', x: width - margin - roomWidth * 0.5, y: height - margin - roomHeight * 0.5 }
  ];

  locations.forEach(loc => {
    // Background box - much larger
    const box = this.add.rectangle(loc.x, loc.y, roomWidth, roomHeight, 0x333333);
    box.setStrokeStyle(4, 0x666666);
    box.setInteractive({ useHandCursor: true });
    
    // Label - bigger and more visible
    const label = this.add.text(loc.x, loc.y - roomHeight * 0.4, loc.name.toUpperCase(), {
      fontSize: '28px',
      color: '#fff',
      fontStyle: 'bold',
      stroke: '#000',
      strokeThickness: 4
    }).setOrigin(0.5);

    locationBoxes[loc.name] = { box, label, x: loc.x, y: loc.y };
  });

  // Create character sprites - bigger
  const characters = ['player', 'girl', 'npc1', 'npc2'];
  characters.forEach(char => {
    const sprite = this.add.circle(0, 0, 20, COLORS[char]);
    sprite.setStrokeStyle(3, 0xffffff);
    characterSprites[char] = sprite;

    // Character label - use actual names
    const charName = gameState.characters[char]?.name || char.toUpperCase();
    const label = this.add.text(0, 0, charName, {
      fontSize: '12px',
      color: '#fff',
      fontStyle: 'bold',
      stroke: '#000',
      strokeThickness: 2
    }).setOrigin(0.5);
    sprite.label = label;
  });

  // Update initial positions
  updateCharacterPositions();
}

function updateScene() {
  updateCharacterPositions();
}

function updateCharacterPositions() {
  if (!sceneInstance) return;

  Object.keys(gameState.characters).forEach(charKey => {
    const char = gameState.characters[charKey];
    const location = locationBoxes[char.location];
    
    if (location && characterSprites[charKey]) {
      // Position with larger offset to avoid overlap - rooms are bigger now
      const offsetMap = {
        player: { x: -50, y: -50 },
        girl: { x: 50, y: -50 },
        npc1: { x: -50, y: 50 },
        npc2: { x: 50, y: 50 }
      };

      const offset = offsetMap[charKey] || { x: 0, y: 0 };
      characterSprites[charKey].setPosition(
        location.x + offset.x,
        location.y + offset.y
      );
      characterSprites[charKey].label.setPosition(
        location.x + offset.x,
        location.y + offset.y
      );
    }
  });
}

// Initialize location buttons
function initLocationButtons() {
  const container = document.getElementById('location-buttons');
  container.innerHTML = '';
  
  LOCATIONS.forEach(loc => {
    const btn = document.createElement('button');
    btn.textContent = loc.charAt(0).toUpperCase() + loc.slice(1);
    btn.dataset.location = loc;
    btn.addEventListener('click', () => selectLocation(loc));
    container.appendChild(btn);
  });
}

function selectLocation(location) {
  if (turnInProgress) return;
  
  selectedLocation = location;
  
  // Update button states
  document.querySelectorAll('#location-buttons button').forEach(btn => {
    if (btn.dataset.location === location) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
  
  // Enable confirm button
  document.getElementById('confirm-btn').disabled = false;
  document.getElementById('status-text').textContent = `Selected: ${location}. Click "Confirm & Run Turn" to proceed.`;
}

function randomLocation() {
  // Simply return a random location from all available locations
  return LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
}

function placeCharactersRandomly(playerLocation) {
  // Update player location
  gameState.characters.player.location = playerLocation;
  
  // Place all other characters completely randomly
  // Multiple characters can end up in the same room
  gameState.characters.girl.location = randomLocation();
  gameState.characters.npc1.location = randomLocation();
  gameState.characters.npc2.location = randomLocation();
  
  updateCharacterPositions();
}

// Update maid stats display - only Sakura's stats
function updateMaidStats() {
  const statsContainer = document.getElementById('maid-stats');
  const stats = gameState.stats;
  const sakuraData = gameState.sakuraData || { 
    lust: 0, 
    gropeCount: 0, 
    sexCount: 0, 
    sexTypes: [],
    encountersByNPC: { npc1: 0, npc2: 0 },
    gropeByNPC: { npc1: 0, npc2: 0 }
  };
  const lust = stats.lust || 0;
  const lustColor = lust > 90 ? '#ff4444' : lust > 70 ? '#ff8844' : lust > 50 ? '#ffaa44' : '#4a9eff';
  
  // Group sex types by type and count
  const sexTypeCounts = {};
  sakuraData.sexTypes.forEach(st => {
    const type = st.type || 'unknown';
    sexTypeCounts[type] = (sexTypeCounts[type] || 0) + 1;
  });
  const sexTypesList = Object.entries(sexTypeCounts)
    .map(([type, count]) => `${type.charAt(0).toUpperCase() + type.slice(1)} (${count}x)`)
    .join(', ') || 'None';
  
  statsContainer.innerHTML = `
    <div class="maid-stat-item" style="background: ${lust > 90 ? '#331111' : '#222'}; border: 2px solid ${lustColor};">
      <div class="maid-stat-label">🔥 Lust</div>
      <div class="maid-stat-value" style="color: ${lustColor}; font-size: 18px;">${lust}%</div>
      ${lust > 90 ? '<div style="color: #ff4444; font-size: 10px; margin-top: 2px;">⚠️ CRITICAL</div>' : ''}
    </div>
    <div class="maid-stat-item">
      <div class="maid-stat-label">Sakura → Marcus (Love)</div>
      <div class="maid-stat-value">${stats.girl_to_npc1?.love || 0}%</div>
    </div>
    <div class="maid-stat-item">
      <div class="maid-stat-label">Sakura → Ethan (Love)</div>
      <div class="maid-stat-value">${stats.girl_to_npc2?.love || 0}%</div>
    </div>
    <div class="maid-stat-item">
      <div class="maid-stat-label">Sakura → Player (Love)</div>
      <div class="maid-stat-value">${stats.girl_to_player?.love || 0}%</div>
    </div>
    <div class="maid-stat-item" style="background: #222; border: 1px solid #555;">
      <div class="maid-stat-label">👋 Grope Count</div>
      <div class="maid-stat-value">${sakuraData.gropeCount || 0}</div>
    </div>
    <div class="maid-stat-item" style="background: #222; border: 1px solid #555;">
      <div class="maid-stat-label">🔥 Sex Count</div>
      <div class="maid-stat-value">${sakuraData.sexCount || 0}</div>
    </div>
    ${sakuraData.sexCount > 0 ? `
    <div class="maid-stat-item" style="background: #222; border: 1px solid #555;">
      <div class="maid-stat-label">Types</div>
      <div class="maid-stat-value" style="font-size: 11px;">${sexTypesList}</div>
    </div>` : ''}
  `;
}

function updateDialogue(result) {
  const dialogueBox = document.getElementById('dialogue-box');
  const npcName = result.npc ? gameState.characters[result.npc]?.name || result.npc.toUpperCase() : '';
  
  // Update image if provided (AI decides which image to show)
  if (result.image) {
    changeMaidImage(result.image);
  } else if (!result.dialogue) {
    // Reset to normal if no dialogue
    changeMaidImage('normal');
  }
  
  if (result.encounter) {
    // Sexual encounter happened!
    dialogueBox.innerHTML = `
      <div style="background: #331111; padding: 12px; border-radius: 6px; border: 3px solid #ff4444; margin-bottom: 10px;">
        <p style="margin: 0 0 5px 0; color: #ff4444; font-weight: bold; font-size: 14px;">🔥 SEXUAL ENCOUNTER! 🔥</p>
        <p style="margin: 0; color: #fff; font-size: 13px;">${result.encounter.npcName} and Sakura had a sexual encounter at the <strong>${result.encounter.location}</strong>!</p>
        <p style="margin: 0; color: #ccc; font-size: 11px; margin-top: 5px;">Lust Level: ${result.encounter.lust_level}%</p>
      </div>
      ${result.dialogue ? `
        <p style="margin: 0 0 5px 0; color: #fff;"><strong>${npcName}:</strong></p>
        <p style="margin: 0 0 5px 0; color: #fff;">"${result.dialogue}"</p>
        <p style="margin: 0; color: #ccc; font-size: 11px;">Emotion: ${result.emotion}</p>
      ` : ''}
    `;
  } else if (result.dialogue && result.npc) {
    dialogueBox.innerHTML = `
      <p style="margin: 0 0 5px 0; color: #fff;"><strong>${npcName}:</strong></p>
      <p style="margin: 0 0 5px 0; color: #fff;">"${result.dialogue}"</p>
      ${result.sakuraResponse ? `
        <p style="margin: 8px 0 5px 0; color: #fff;"><strong>Sakura:</strong></p>
        <p style="margin: 0 0 5px 0; color: #ffaa44;">"${result.sakuraResponse}"</p>
      ` : ''}
      <p style="margin: 0; color: #ccc; font-size: 11px;">Emotion: ${result.emotion}</p>
    `;
  } else {
    dialogueBox.innerHTML = '<p style="color: #ccc; margin: 0;">No courtship this turn.</p>';
    // Reset to normal image if no courtship
    if (!result.image) {
      changeMaidImage('normal');
    }
  }
  
  // Update stats and sakuraData if provided
  if (result.stats) {
    gameState.stats = result.stats;
  }
  if (result.sakuraData) {
    gameState.sakuraData = result.sakuraData;
  }
  if (result.day !== undefined && result.timeOfDay) {
    gameState.day = result.day;
    gameState.timeOfDay = result.timeOfDay;
    updateTimeBackground();
  }
  updateMaidStats();
}

// Confirm and run turn
async function confirmAndRunTurn() {
  if (!selectedLocation || turnInProgress) return;
  
  turnInProgress = true;
  const confirmBtn = document.getElementById('confirm-btn');
  const statusText = document.getElementById('status-text');
  
  // Disable all buttons
  confirmBtn.disabled = true;
  document.querySelectorAll('#location-buttons button').forEach(btn => {
    btn.disabled = true;
  });
  
  statusText.textContent = 'Placing characters...';
  
  // Update player location
  gameState.characters.player.location = selectedLocation;
  
  // Place other characters randomly
  setTimeout(() => {
    placeCharactersRandomly(selectedLocation);
    statusText.textContent = 'Running simulation...';
    
    // Run the turn
    makeTurn(gameState)
      .then(result => {
        console.log('Turn result:', result);
        updateDialogue(result);
        
        // Update game state with any character location changes from server
        if (result.gameState && result.gameState.characters) {
          gameState.characters = { ...gameState.characters, ...result.gameState.characters };
          updateCharacterPositions();
        }
        
        // Update event history if provided
        if (result.eventHistory) {
          updateEventHistory(result.eventHistory);
        }
        
        statusText.textContent = 'Turn completed! Select your next location.';
        
        // Reset for next turn
        selectedLocation = null;
        turnInProgress = false;
        confirmBtn.disabled = true;
        document.querySelectorAll('#location-buttons button').forEach(btn => {
          btn.disabled = false;
          btn.classList.remove('selected');
        });
      })
      .catch(error => {
        console.error('Error processing turn:', error);
        document.getElementById('dialogue-box').innerHTML = 
          `<p style="color: #ff4444; margin: 0;">Error: ${error.message}</p>`;
        statusText.textContent = 'Error occurred. Please try again.';
        
        // Reset
        selectedLocation = null;
        turnInProgress = false;
        confirmBtn.disabled = false;
        document.querySelectorAll('#location-buttons button').forEach(btn => {
          btn.disabled = false;
          btn.classList.remove('selected');
        });
      });
  }, 500);
}

// Reset game
function resetGame() {
  gameState = {
    characters: {
      player: { location: 'bar', name: 'Player' },
      girl: { location: 'bar', name: 'Sakura' },
      npc1: { location: 'tables', name: 'Marcus' },
      npc2: { location: 'kitchen', name: 'Ethan' }
    },
    locations: LOCATIONS,
    stats: {
      npc1_to_girl: { love: 30 },
      npc2_to_girl: { love: 25 },
      girl_to_npc1: { love: 10 },
      girl_to_npc2: { love: 8 },
      girl_to_player: { love: 50 },
      lust: 0
    },
    personalities: {
      npc1: { traits: ['bold', 'confident'], jealousy: 40 },
      npc2: { traits: ['shy', 'persistent'], jealousy: 30 },
      girl: { traits: ['kind', 'loyal'], jealousy: 20 }
    },
    sakuraData: {
      lust: 0,
      gropeCount: 0,
      sexCount: 0,
      sexTypes: [],
      encountersByNPC: {
        npc1: 0,
        npc2: 0
      },
      gropeByNPC: {
        npc1: 0,
        npc2: 0
      }
    },
    day: 1,
    timeOfDay: 'morning',
    shortTermMemory: []
  };
  
  selectedLocation = null;
  turnInProgress = false;
  
  updateCharacterPositions();
  updateMaidStats();
  changeMaidImage('normal'); // Reset to normal image
  updateEventHistory([]); // Clear event history
  document.getElementById('dialogue-box').innerHTML = '<p style="color: #ccc; margin: 0;">No dialogue yet.</p>';
  document.getElementById('status-text').textContent = 'Select your location to start the turn.';
  document.getElementById('confirm-btn').disabled = true;
  document.querySelectorAll('#location-buttons button').forEach(btn => {
    btn.disabled = false;
    btn.classList.remove('selected');
  });
}

// Character sheets data
const CHARACTER_SHEETS = {
  marcus: {
    name: 'Marcus',
    age: 28,
    description: 'Bold and confident man with a charming smile.',
    traits: ['Bold', 'Confident', 'Charismatic', 'Persistent', 'Competitive'],
    approach: 'Direct and forward, takes initiative',
    motivation: 'Wants to seduce Sakura, enjoys the chase'
  },
  ethan: {
    name: 'Ethan',
    age: 25,
    description: 'Shy but persistent young man, more subtle approach.',
    traits: ['Shy', 'Persistent', 'Patient', 'Romantic', 'Sensitive'],
    approach: 'Slow and steady, builds emotional connection',
    motivation: 'Secretly in love, wants genuine connection'
  },
  sakura: {
    name: 'Sakura',
    age: 22,
    description: 'Player\'s girlfriend. Kind, loyal, but vulnerable when alone.',
    traits: ['Kind', 'Loyal', 'Innocent', 'Curious', 'Conflicted'],
    approach: 'Tries to resist but struggles with temptation',
    motivation: 'Loves player but feels desire when alone with others'
  }
};

// Update character sheets display
function updateCharacterSheets() {
  const container = document.getElementById('character-sheets');
  container.innerHTML = '';
  
  Object.values(CHARACTER_SHEETS).forEach(char => {
    const sheet = document.createElement('div');
    sheet.className = 'character-sheet';
    sheet.innerHTML = `
      <h4>${char.name} (Age ${char.age})</h4>
      <div class="character-sheet-item">
        <div class="character-sheet-label">Description</div>
        <div class="character-sheet-value">${char.description}</div>
      </div>
      <div class="character-sheet-item">
        <div class="character-sheet-label">Traits</div>
        <div class="character-sheet-value">${char.traits.join(', ')}</div>
      </div>
      <div class="character-sheet-item">
        <div class="character-sheet-label">Approach</div>
        <div class="character-sheet-value">${char.approach}</div>
      </div>
      <div class="character-sheet-item">
        <div class="character-sheet-label">Motivation</div>
        <div class="character-sheet-value">${char.motivation}</div>
      </div>
    `;
    container.appendChild(sheet);
  });
}

// Update time-based background
function updateTimeBackground() {
  const timeOfDay = gameState.timeOfDay || 'morning';
  const day = gameState.day || 1;
  
  // Remove all time classes
  document.body.classList.remove('time-morning', 'time-afternoon', 'time-night');
  // Add current time class
  document.body.classList.add(`time-${timeOfDay}`);
  
  // Update status text if it exists
  const statusText = document.getElementById('status-text');
  if (statusText && day) {
    const timeLabels = {
      morning: 'Morning',
      afternoon: 'Afternoon',
      night: 'Night'
    };
    // Don't override status text if turn is in progress
    if (!turnInProgress) {
      statusText.textContent = `Day ${day} - ${timeLabels[timeOfDay] || timeOfDay}`;
    }
  }
}

// Update event history display - grouped by day
function updateEventHistory(eventHistory) {
  const container = document.getElementById('event-history');
  
  if (!eventHistory || eventHistory.length === 0) {
    container.innerHTML = '<p style="color: #ccc; margin: 0;">No events yet.</p>';
    return;
  }
  
  // Group events by day
  const eventsByDay = {};
  eventHistory.forEach(event => {
    const day = event.day || 1;
    if (!eventsByDay[day]) {
      eventsByDay[day] = [];
    }
    eventsByDay[day].push(event);
  });
  
  // Sort days descending
  const sortedDays = Object.keys(eventsByDay).sort((a, b) => Number(b) - Number(a));
  
  let html = '';
  sortedDays.forEach(day => {
    const events = eventsByDay[day];
    const timeLabels = {
      morning: 'Morning',
      afternoon: 'Afternoon',
      night: 'Night'
    };
    
    // Get time of day from first event (all events in same day should have same timeOfDay, but we'll use first)
    const firstTime = events[0]?.timeOfDay || 'morning';
    
    html += `
      <div style="margin-bottom: 15px;">
        <div style="font-size: 12px; font-weight: bold; color: #4a9eff; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid #444;">
          --- Day ${day} (${timeLabels[firstTime] || firstTime}) ---
        </div>
    `;
    
    events.reverse().forEach((event, idx) => {
      const eventTypeIcon = event.type === 'encounter' ? '🔥' : 
                           event.type === 'grope' ? '👋' :
                           event.type === 'significant_progression' ? '⭐' : '💬';
      const eventTypeClass = event.type === 'encounter' ? '#ff4444' : 
                            event.type === 'grope' ? '#ffaa44' :
                            event.type === 'significant_progression' ? '#ffaa44' : '#4a9eff';
      
      html += `
        <div style="margin-bottom: 6px; padding: 6px; background: #111; border-radius: 4px; border-left: 3px solid ${eventTypeClass};">
          <div style="font-size: 10px; color: #ccc;">${eventTypeIcon} ${event.npcName || 'Unknown'}</div>
          <div style="font-size: 11px; color: #fff; margin-top: 2px;">${event.description}</div>
          <div style="font-size: 9px; color: #999; margin-top: 2px;">Location: ${event.location || 'Unknown'}</div>
        </div>
      `;
    });
    
    html += `</div>`;
  });
  
  container.innerHTML = html;
}

// Initialize UI
initLocationButtons();
updateMaidStats();
updateCharacterSheets();
updateEventHistory([]); // Initialize event history
updateTimeBackground(); // Initialize time background

// Tab switching functionality
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;
    
    // Remove active class from all buttons and tabs
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    
    // Add active class to clicked button and corresponding tab
    btn.classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
  });
});

// Event listeners
document.getElementById('confirm-btn').addEventListener('click', confirmAndRunTurn);
document.getElementById('reset-btn').addEventListener('click', resetGame);

// Initialize Phaser game
const game = new Phaser.Game(config);
